"""Load films, vectors, availability and genome tags into Postgres + pgvector (ADR-0020)."""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import polars as pl
import psycopg

from . import config
from .catalogue import AVAIL_PATH, META_PATH
from .embed import IDS_PATH, PREMISE_PATH
from .infer import MOOD_CONF_PATH, MOOD_FULL_PATH, MOOD_PCA_PATH
from .movielens import STATS_PATH, TAGS_PATH

SCHEMA = Path(__file__).with_name("schema.sql").read_text()


def _vec(a: np.ndarray) -> str:
    return "[" + ",".join(f"{x:.6g}" for x in a.tolist()) + "]"


def _arr(xs) -> list[str]:
    return list(xs or [])


def run_load(dsn: str = config.DATABASE_URL) -> None:
    meta = pl.read_parquet(META_PATH)
    if STATS_PATH.exists():
        meta = meta.join(pl.read_parquet(STATS_PATH), on="tmdb_id", how="left")
    else:
        meta = meta.with_columns(pl.lit(None).alias("ml_n_ratings"), pl.lit(None).alias("ml_mean_rating"))
    ids = np.load(IDS_PATH)
    premise, mood, mood_full, conf = (
        np.load(PREMISE_PATH), np.load(MOOD_PCA_PATH), np.load(MOOD_FULL_PATH).astype(np.float32), np.load(MOOD_CONF_PATH)
    )
    conf_of = dict(zip(ids.tolist(), conf.tolist()))
    tags = json.loads(TAGS_PATH.read_text())

    with psycopg.connect(dsn) as conn, conn.cursor() as cur:
        cur.execute(SCHEMA)
        cur.execute("TRUNCATE availability, film_vectors, films, genome_tags")

        cols = ["tmdb_id", "imdb_id", "title", "original_title", "original_language", "release_date", "year",
                "runtime", "overview", "tagline", "genres", "keywords", "directors", "writers", "composers",
                "cinematographers", "cast", "vote_average", "vote_count", "popularity", "poster_path",
                "backdrop_path", "ml_n_ratings", "ml_mean_rating", "mood_conf"]
        with cur.copy(f'COPY films ({",".join(chr(34)+c+chr(34) for c in cols)}) FROM STDIN') as cp:
            for r in meta.iter_rows(named=True):
                cp.write_row([
                    r["tmdb_id"], r["imdb_id"], r["title"], r["original_title"], r["original_language"],
                    r["release_date"], r["year"], r["runtime"], r["overview"], r["tagline"],
                    _arr(r["genres"]), _arr(r["keywords"]), _arr(r["directors"]), _arr(r["writers"]),
                    _arr(r["composers"]), _arr(r["cinematographers"]), _arr(r["cast"]),
                    r["vote_average"], r["vote_count"], r["popularity"], r["poster_path"], r["backdrop_path"],
                    r["ml_n_ratings"], r["ml_mean_rating"], conf_of.get(r["tmdb_id"], 0.0),
                ])

        with cur.copy("COPY film_vectors (tmdb_id, premise, mood, mood_full) FROM STDIN") as cp:
            for i, t in enumerate(ids.tolist()):
                cp.write_row([t, _vec(premise[i]), _vec(mood[i]), _vec(mood_full[i])])

        avail = pl.read_parquet(AVAIL_PATH).unique(subset=["tmdb_id", "region", "kind", "provider_id"])
        with cur.copy("COPY availability (tmdb_id, region, kind, provider_id, provider_name, logo_path) FROM STDIN") as cp:
            for r in avail.iter_rows():
                cp.write_row(list(r))

        with cur.copy("COPY genome_tags (position, tag) FROM STDIN") as cp:
            for i, t in enumerate(tags):
                cp.write_row([i, t])

        conn.commit()
        n_f, n_v, n_a = (cur.execute(f"SELECT count(*) FROM {t}").fetchone()[0] for t in ("films", "film_vectors", "availability"))
        print(f"loaded films={n_f} vectors={n_v} availability={n_a} tags={len(tags)} into {dsn.split('@')[-1]}")
