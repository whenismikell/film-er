"""Tag Genome join (ADR-0019): MovieLens movieId -> tmdbId, dense 1128-tag relevance matrix.

Output: data/out/genome.npz (tmdb_ids int64[M], matrix float32[M,1128]), data/out/genome_tags.json,
and data/out/ml_stats.parquet (per tmdb id: rating count and mean, for the popularity prior).
"""
from __future__ import annotations

import json

import duckdb
import numpy as np

from . import config

GENOME_PATH = config.OUT / "genome.npz"
TAGS_PATH = config.OUT / "genome_tags.json"
STATS_PATH = config.OUT / "ml_stats.parquet"


def run_genome() -> None:
    ml = config.ML_RAW
    con = duckdb.connect()
    con.execute(f"CREATE VIEW links AS SELECT movieId, tmdbId FROM read_csv('{ml / 'links.csv'}') WHERE tmdbId IS NOT NULL")

    tags = con.execute(f"SELECT tagId, tag FROM read_csv('{ml / 'genome-tags.csv'}') ORDER BY tagId").fetchall()
    tag_ids = np.array([t[0] for t in tags], dtype=np.int64)
    tag_names = [t[1] for t in tags]
    tag_pos = {t: i for i, t in enumerate(tag_ids)}

    # One tmdbId can appear under two movieIds (re-releases); keep the lowest movieId.
    rows = con.execute(
        f"""
        WITH g AS (SELECT movieId, tagId, relevance FROM read_csv('{ml / 'genome-scores.csv'}')),
             first_link AS (SELECT tmdbId, min(movieId) AS movieId FROM links GROUP BY tmdbId)
        SELECT fl.tmdbId, g.tagId, g.relevance
        FROM g JOIN first_link fl USING (movieId)
        ORDER BY fl.tmdbId, g.tagId
        """
    ).fetchnumpy()
    tmdb = rows["tmdbId"].astype(np.int64)
    tid = rows["tagId"].astype(np.int64)
    rel = rows["relevance"].astype(np.float32)

    ids, inverse = np.unique(tmdb, return_inverse=True)
    matrix = np.zeros((len(ids), len(tag_ids)), dtype=np.float32)
    cols = np.fromiter((tag_pos[t] for t in tid), dtype=np.int64, count=len(tid))
    matrix[inverse, cols] = rel

    np.savez_compressed(GENOME_PATH, tmdb_ids=ids, matrix=matrix)
    TAGS_PATH.write_text(json.dumps(tag_names, ensure_ascii=False))
    print(f"genome: {len(ids)} films x {len(tag_ids)} tags -> {GENOME_PATH}")

    con.execute(
        f"""
        COPY (
            SELECT l.tmdbId AS tmdb_id, count(*) AS ml_n_ratings, avg(r.rating) AS ml_mean_rating
            FROM read_csv('{ml / 'ratings.csv'}') r JOIN links l USING (movieId)
            GROUP BY l.tmdbId
        ) TO '{STATS_PATH}' (FORMAT PARQUET)
        """
    )
    n = con.execute(f"SELECT count(*) FROM '{STATS_PATH}'").fetchone()[0]
    print(f"ml stats: {n} films -> {STATS_PATH}")
