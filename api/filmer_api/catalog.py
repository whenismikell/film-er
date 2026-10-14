"""In-memory catalogue: vectors, facets and the stats the scorer needs (ADR-0016, ADR-0025).

Loaded once at startup from Postgres. ~23k films x (384 + 128) floats is ~50 MB.
Availability masks are built per region on first use and cached.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field

import numpy as np

from .db import pool

FACET_PREFIX = {"directors": "d:", "writers": "w:", "composers": "c:", "cinematographers": "p:", "cast": "a:"}


@dataclass
class Catalog:
    ids: np.ndarray                     # int64 [N]
    idx: dict[int, int]                 # tmdb_id -> row
    mood: np.ndarray                    # float32 [N,128], unit-norm
    premise: np.ndarray                 # float32 [N,384], unit-norm
    mood_z: np.ndarray                  # z-scored mood for agreement weights
    premise_z: np.ndarray
    conf: np.ndarray                    # float32 [N], 1 = real genome
    pop_pct: np.ndarray                 # float32 [N], percentile of vote_count in [0,1]
    quality_ok: np.ndarray              # bool [N], serving floor
    facets: list[list[int]]             # per film: facet ids
    facet_films: dict[int, np.ndarray]  # facet id -> film rows
    n_facets: np.ndarray                # int [N]
    _region_masks: dict[str, np.ndarray] = field(default_factory=dict)

    def region_mask(self, region: str) -> np.ndarray:
        region = region.upper()
        if region not in self._region_masks:
            with pool.connection() as conn:
                rows = conn.execute("SELECT DISTINCT tmdb_id FROM availability WHERE region = %s", (region,)).fetchall()
            mask = np.zeros(len(self.ids), dtype=bool)
            for r in rows:
                i = self.idx.get(r["tmdb_id"])
                if i is not None:
                    mask[i] = True
            self._region_masks[region] = mask
        return self._region_masks[region]


def _unit(x: np.ndarray) -> np.ndarray:
    return x / np.clip(np.linalg.norm(x, axis=1, keepdims=True), 1e-9, None)


def _z(x: np.ndarray) -> np.ndarray:
    return (x - x.mean(0)) / np.clip(x.std(0), 1e-6, None)


def load_catalog(min_vote_average: float, min_vote_count: int) -> Catalog:
    with pool.connection() as conn:
        rows = conn.execute(
            """
            SELECT f.tmdb_id, f.vote_average, f.vote_count, f.mood_conf,
                   f.directors, f.writers, f.composers, f.cinematographers, f."cast",
                   v.premise::text AS premise, v.mood::text AS mood
            FROM films f JOIN film_vectors v USING (tmdb_id)
            ORDER BY f.tmdb_id
            """
        ).fetchall()

    n = len(rows)
    ids = np.fromiter((r["tmdb_id"] for r in rows), dtype=np.int64, count=n)
    premise = np.array([json.loads(r["premise"]) for r in rows], dtype=np.float32)
    mood = np.array([json.loads(r["mood"]) for r in rows], dtype=np.float32)
    conf = np.fromiter((r["mood_conf"] or 0.0 for r in rows), dtype=np.float32, count=n)
    vote_count = np.fromiter((r["vote_count"] or 0 for r in rows), dtype=np.float64, count=n)
    vote_avg = np.fromiter((r["vote_average"] or 0.0 for r in rows), dtype=np.float32, count=n)
    pop_pct = (np.argsort(np.argsort(vote_count)) / max(n - 1, 1)).astype(np.float32)

    facet_id: dict[str, int] = {}
    facets: list[list[int]] = []
    buckets: dict[int, list[int]] = {}
    for row_i, r in enumerate(rows):
        mine = []
        for col, prefix in FACET_PREFIX.items():
            for name in r[col] or []:
                fid = facet_id.setdefault(prefix + name, len(facet_id))
                mine.append(fid)
                buckets.setdefault(fid, []).append(row_i)
        facets.append(mine)

    return Catalog(
        ids=ids,
        idx={int(t): i for i, t in enumerate(ids)},
        mood=_unit(mood),
        premise=_unit(premise),
        mood_z=_z(mood),
        premise_z=_z(premise),
        conf=conf,
        pop_pct=pop_pct,
        quality_ok=(vote_avg >= min_vote_average) & (vote_count >= min_vote_count),
        facets=facets,
        facet_films={k: np.array(v, dtype=np.int64) for k, v in buckets.items()},
        n_facets=np.fromiter((len(f) for f in facets), dtype=np.int64, count=n),
    )
