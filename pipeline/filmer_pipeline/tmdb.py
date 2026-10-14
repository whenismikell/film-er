"""TMDB catalogue pull: discover films above the vote-count floor, then fetch full details.

Output: data/raw/tmdb/ids.json (discovered ids) and data/raw/tmdb/films.jsonl (one film per line,
with keywords, credits and watch/providers appended). Resumable: already-fetched ids are skipped.
"""
from __future__ import annotations

import asyncio
import json
import time
from datetime import date
from pathlib import Path

import httpx
from tqdm import tqdm

from . import config

BASE = "https://api.themoviedb.org/3"
IDS_PATH = config.TMDB_RAW / "ids.json"
FILMS_PATH = config.TMDB_RAW / "films.jsonl"
APPEND = "keywords,credits,watch/providers,release_dates"


def _auth() -> tuple[dict, dict]:
    key = config.TMDB_API_KEY
    if not key:
        raise SystemExit("TMDB_API_KEY is empty. Copy .env.example to .env and fill it in.")
    if len(key) > 40:  # v4 read access token (JWT)
        return {"Authorization": f"Bearer {key}"}, {}
    return {}, {"api_key": key}


class RateLimiter:
    """Simple token bucket so bursts never exceed `rps` requests per second."""

    def __init__(self, rps: float):
        self.interval = 1.0 / rps
        self.next_at = time.monotonic()
        self.lock = asyncio.Lock()

    async def wait(self):
        async with self.lock:
            now = time.monotonic()
            if self.next_at > now:
                await asyncio.sleep(self.next_at - now)
                now = time.monotonic()
            self.next_at = max(self.next_at, now) + self.interval


class TMDB:
    def __init__(self):
        self.headers, self.params = _auth()
        self.client = httpx.AsyncClient(base_url=BASE, headers=self.headers, timeout=30)
        self.sem = asyncio.Semaphore(config.TMDB_CONCURRENCY)
        self.limiter = RateLimiter(config.TMDB_RPS)

    async def get(self, path: str, **params) -> dict | None:
        params = {**self.params, **params}
        for attempt in range(6):
            async with self.sem:
                await self.limiter.wait()
                try:
                    r = await self.client.get(path, params=params)
                except httpx.HTTPError:
                    await asyncio.sleep(2**attempt)
                    continue
            if r.status_code == 200:
                return r.json()
            if r.status_code == 404:
                return None
            if r.status_code == 429:
                await asyncio.sleep(float(r.headers.get("Retry-After", "2")) + 0.5)
                continue
            if r.status_code >= 500:
                await asyncio.sleep(2**attempt)
                continue
            r.raise_for_status()
        raise RuntimeError(f"TMDB gave up on {path} {params}")

    async def close(self):
        await self.client.aclose()


async def _discover_year(api: TMDB, year: int) -> list[int]:
    ids: list[int] = []
    page = 1
    while True:
        data = await api.get(
            "/discover/movie",
            primary_release_year=year,
            **{"vote_count.gte": config.MIN_VOTE_COUNT},
            sort_by="vote_count.desc",
            include_adult="false",
            include_video="false",
            language="en-US",
            page=page,
        )
        if not data:
            break
        ids.extend(m["id"] for m in data.get("results", []))
        if page >= min(data.get("total_pages", 1), 500):
            break
        page += 1
    return ids


async def discover() -> list[int]:
    api = TMDB()
    years = list(range(config.YEAR_FROM, date.today().year + 1))
    ids: set[int] = set()
    try:
        tasks = [_discover_year(api, y) for y in years]
        for coro in tqdm(asyncio.as_completed(tasks), total=len(tasks), desc="discover by year"):
            ids.update(await coro)
    finally:
        await api.close()
    out = sorted(ids)
    IDS_PATH.write_text(json.dumps(out))
    return out


def _already_fetched(path: Path) -> set[int]:
    if not path.exists():
        return set()
    seen = set()
    with path.open() as f:
        for line in f:
            try:
                seen.add(json.loads(line)["id"])
            except (KeyError, json.JSONDecodeError):
                continue
    return seen


def _slim(m: dict) -> dict:
    """Keep only what the pipeline and the app need; drop the heavy noise."""
    crew = m.get("credits", {}).get("crew", []) or []
    cast = m.get("credits", {}).get("cast", []) or []

    def crew_job(*jobs):
        return [c["name"] for c in crew if c.get("job") in jobs]

    providers = m.get("watch/providers", {}).get("results", {}) or {}
    avail = {}
    for region, block in providers.items():
        entry = {}
        for kind in ("flatrate", "rent", "buy", "free", "ads"):
            if block.get(kind):
                entry[kind] = [
                    {"id": p["provider_id"], "name": p["provider_name"], "logo": p.get("logo_path")}
                    for p in block[kind]
                ]
        if entry:
            avail[region] = entry

    return {
        "id": m["id"],
        "imdb_id": m.get("imdb_id"),
        "title": m.get("title"),
        "original_title": m.get("original_title"),
        "original_language": m.get("original_language"),
        "release_date": m.get("release_date") or None,
        "runtime": m.get("runtime"),
        "overview": m.get("overview") or "",
        "tagline": m.get("tagline") or "",
        "genres": [g["name"] for g in m.get("genres", [])],
        "keywords": [k["name"] for k in (m.get("keywords", {}).get("keywords", []) or [])],
        "vote_average": m.get("vote_average"),
        "vote_count": m.get("vote_count"),
        "popularity": m.get("popularity"),
        "poster_path": m.get("poster_path"),
        "backdrop_path": m.get("backdrop_path"),
        "adult": m.get("adult", False),
        "directors": crew_job("Director"),
        "writers": crew_job("Writer", "Screenplay", "Story", "Novel"),
        "composers": crew_job("Original Music Composer", "Music"),
        "cinematographers": crew_job("Director of Photography"),
        "cast": [c["name"] for c in sorted(cast, key=lambda c: c.get("order", 99))[:5]],
        "availability": avail,
    }


async def details(ids: list[int]) -> int:
    done = _already_fetched(FILMS_PATH)
    todo = [i for i in ids if i not in done]
    if not todo:
        return 0
    api = TMDB()
    written = 0
    try:
        with FILMS_PATH.open("a") as out:
            async def one(i: int):
                m = await api.get(f"/movie/{i}", append_to_response=APPEND, language="en-US")
                return _slim(m) if m else None

            batch = 400
            for start in tqdm(range(0, len(todo), batch), desc="details", unit="batch"):
                results = await asyncio.gather(*(one(i) for i in todo[start : start + batch]))
                for r in results:
                    if r and not r["adult"]:
                        out.write(json.dumps(r, ensure_ascii=False) + "\n")
                        written += 1
                out.flush()
    finally:
        await api.close()
    return written


def run_catalogue(rediscover: bool = False) -> None:
    if IDS_PATH.exists() and not rediscover:
        ids = json.loads(IDS_PATH.read_text())
        print(f"using cached discovery: {len(ids)} ids")
    else:
        ids = asyncio.run(discover())
        print(f"discovered {len(ids)} films with vote_count >= {config.MIN_VOTE_COUNT}")
    n = asyncio.run(details(ids))
    print(f"fetched {n} new films -> {FILMS_PATH}")
