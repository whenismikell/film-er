from __future__ import annotations

from .config import settings
from .db import pool
from .models import Card, Provider


def _img(path: str | None, size: str) -> str | None:
    return f"{settings.image_base}/{size}{path}" if path else None


def build_cards(tmdb_ids: list[int], region: str) -> list[Card]:
    if not tmdb_ids:
        return []
    with pool.connection() as conn:
        films = conn.execute(
            """SELECT tmdb_id, title, original_title, original_language, year, runtime, vote_average,
                      poster_path, backdrop_path, overview, tagline, genres, directors, "cast"
               FROM films WHERE tmdb_id = ANY(%s)""",
            (tmdb_ids,),
        ).fetchall()
        avail = conn.execute(
            """SELECT tmdb_id, kind, provider_id, provider_name, logo_path
               FROM availability WHERE region = %s AND tmdb_id = ANY(%s)
               ORDER BY kind, provider_id""",
            (region.upper(), tmdb_ids),
        ).fetchall()

    providers: dict[int, dict[str, list[Provider]]] = {t: {} for t in tmdb_ids}
    for a in avail:
        providers[a["tmdb_id"]].setdefault(a["kind"], []).append(
            Provider(id=a["provider_id"], name=a["provider_name"], logo=_img(a["logo_path"], "w92"))
        )

    by_id = {f["tmdb_id"]: f for f in films}
    out = []
    for t in tmdb_ids:  # keep scorer order
        f = by_id.get(t)
        if not f:
            continue
        out.append(
            Card(
                tmdb_id=t,
                title=f["title"],
                original_title=f["original_title"] if f["original_title"] != f["title"] else None,
                original_language=f["original_language"],
                year=f["year"],
                runtime=f["runtime"],
                vote_average=f["vote_average"],
                poster=_img(f["poster_path"], "w500"),
                backdrop=_img(f["backdrop_path"], "w780"),
                overview=f["overview"] or "",
                tagline=f["tagline"] or "",
                genres=f["genres"] or [],
                directors=f["directors"] or [],
                cast=f["cast"] or [],
                providers=providers.get(t, {}),
            )
        )
    return out
