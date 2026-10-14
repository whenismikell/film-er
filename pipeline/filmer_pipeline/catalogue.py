"""Load the raw TMDB jsonl into a tidy metadata frame shared by every later step."""
from __future__ import annotations

import json

import polars as pl

from . import config
from .tmdb import FILMS_PATH

META_PATH = config.OUT / "films.parquet"
AVAIL_PATH = config.OUT / "availability.parquet"


def load_raw() -> list[dict]:
    with FILMS_PATH.open() as f:
        return [json.loads(line) for line in f if line.strip()]


def build_frames() -> tuple[pl.DataFrame, pl.DataFrame]:
    raw = load_raw()
    seen: set[int] = set()
    films, avail = [], []
    for m in raw:
        if m["id"] in seen or not m.get("release_date"):
            continue
        seen.add(m["id"])
        films.append(
            {
                "tmdb_id": m["id"],
                "imdb_id": m.get("imdb_id"),
                "title": m["title"],
                "original_title": m["original_title"],
                "original_language": m["original_language"],
                "release_date": m["release_date"],
                "year": int(m["release_date"][:4]),
                "runtime": m.get("runtime"),
                "overview": m["overview"],
                "tagline": m["tagline"],
                "genres": m["genres"],
                "keywords": m["keywords"],
                "directors": m["directors"],
                "writers": m["writers"],
                "composers": m["composers"],
                "cinematographers": m["cinematographers"],
                "cast": m["cast"],
                "vote_average": m.get("vote_average"),
                "vote_count": m.get("vote_count"),
                "popularity": m.get("popularity"),
                "poster_path": m.get("poster_path"),
                "backdrop_path": m.get("backdrop_path"),
                "has_digital_anywhere": bool(m.get("availability")),
            }
        )
        for region, kinds in (m.get("availability") or {}).items():
            for kind, providers in kinds.items():
                for p in providers:
                    avail.append(
                        {"tmdb_id": m["id"], "region": region, "kind": kind,
                         "provider_id": p["id"], "provider_name": p["name"], "logo_path": p.get("logo")}
                    )
    films_df = pl.DataFrame(films).sort("tmdb_id")
    avail_df = pl.DataFrame(avail) if avail else pl.DataFrame(
        schema={"tmdb_id": pl.Int64, "region": pl.Utf8, "kind": pl.Utf8,
                "provider_id": pl.Int64, "provider_name": pl.Utf8, "logo_path": pl.Utf8})
    return films_df, avail_df


def run_catalogue_frames() -> pl.DataFrame:
    films_df, avail_df = build_frames()
    films_df.write_parquet(META_PATH)
    avail_df.write_parquet(AVAIL_PATH)
    print(f"films: {films_df.height} -> {META_PATH}; availability rows: {avail_df.height} -> {AVAIL_PATH}")
    return films_df


def load_meta() -> pl.DataFrame:
    return pl.read_parquet(META_PATH)
