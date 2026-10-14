"""Drive anchor check (ADR-0009): mood neighbours, premise neighbours and the blend, plus where the
four calibration films land."""
from __future__ import annotations

import numpy as np
import polars as pl

from .catalogue import load_meta
from .embed import IDS_PATH, PREMISE_PATH
from .infer import MOOD_CONF_PATH, MOOD_FULL_PATH, MOOD_PCA_PATH
from .movielens import TAGS_PATH
from . import scoring

ANCHORS = [("Nightcrawler", 2014), ("Baby Driver", 2017), ("Only God Forgives", 2013), ("Collateral", 2004)]


def _find(meta: pl.DataFrame, title: str, year: int) -> int | None:
    hit = meta.filter((pl.col("title") == title) & (pl.col("year").is_between(year - 1, year + 1)))
    return None if hit.is_empty() else int(hit["tmdb_id"][0])


def run_validate(seed_title: str = "Drive", seed_year: int = 2011, top: int = 15) -> None:
    import json

    meta = load_meta()
    ids = np.load(IDS_PATH)
    premise = np.load(PREMISE_PATH)
    mood = np.load(MOOD_PCA_PATH)
    conf = np.load(MOOD_CONF_PATH)
    mood_full = np.load(MOOD_FULL_PATH).astype(np.float32)
    tags = json.loads(TAGS_PATH.read_text())
    idx_of = {t: i for i, t in enumerate(ids)}
    rows = {r["tmdb_id"]: r for r in meta.iter_rows(named=True)}

    seed_id = _find(meta, seed_title, seed_year)
    if seed_id is None:
        raise SystemExit(f"seed {seed_title} ({seed_year}) not in catalogue")
    si = idx_of[seed_id]
    seed_row = rows[seed_id]

    mood_sim = scoring.cosine_to(mood[si], mood)
    prem_sim = scoring.cosine_to(premise[si], premise)
    seed_auth = scoring.author_sets(seed_row)
    auth_sim = np.array([scoring.jaccard(seed_auth, scoring.author_sets(rows[t])) for t in ids], dtype=np.float32)
    blend = scoring.blend(mood_sim, prem_sim, auth_sim)
    for arr in (mood_sim, prem_sim, blend):
        arr[si] = -np.inf

    def show(name: str, arr: np.ndarray):
        print(f"\n== {name}: top {top} for {seed_title} ({seed_year}) ==")
        for rank, i in enumerate(np.argsort(-arr)[:top], 1):
            r = rows[ids[i]]
            flag = "" if conf[i] >= 1.0 else f" (inferred {conf[i]:.2f})"
            print(f"{rank:2d}. {r['title']} ({r['year']})  {arr[i]:.3f}{flag}")

    show("MOOD (Tag Genome, PCA space)", mood_sim)
    show("PREMISE (text embedding)", prem_sim)
    show("BLEND 0.55 mood / 0.35 premise / 0.10 authorship", blend)

    print("\n== seed's strongest genome tags ==")
    top_tags = np.argsort(-mood_full[si])[:15]
    print(", ".join(f"{tags[t]} {mood_full[si][t]:.2f}" for t in top_tags))

    print("\n== calibration anchors (rank out of %d) ==" % len(ids))
    order_m, order_p, order_b = np.argsort(-mood_sim), np.argsort(-prem_sim), np.argsort(-blend)
    rank_m = np.empty(len(ids), int); rank_m[order_m] = np.arange(1, len(ids) + 1)
    rank_p = np.empty(len(ids), int); rank_p[order_p] = np.arange(1, len(ids) + 1)
    rank_b = np.empty(len(ids), int); rank_b[order_b] = np.arange(1, len(ids) + 1)
    for title, year in ANCHORS:
        t = _find(meta, title, year)
        if t is None or t not in idx_of:
            print(f"{title} ({year}): not in catalogue")
            continue
        i = idx_of[t]
        print(f"{title} ({year}): mood #{rank_m[i]}, premise #{rank_p[i]}, blend #{rank_b[i]}")
