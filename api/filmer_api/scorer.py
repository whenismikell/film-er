"""ADR-0016: commonality learning, recomputed from scratch on every call.

Pure functions over the in-memory Catalog so they can be unit-tested and replayed on logged sessions.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .catalog import Catalog
from .config import Settings


@dataclass
class TasteState:
    mood_c: np.ndarray      # centroid, [128]
    premise_c: np.ndarray   # centroid, [384]
    mood_w: np.ndarray      # agreement weights, [128], mean 1
    premise_w: np.ndarray   # agreement weights, [384], mean 1
    author_hits: np.ndarray  # per film: how many of its facets appear among liked films, [N]
    mood_r: np.ndarray | None
    premise_r: np.ndarray | None
    n_liked: int
    n_rejected: int


def agreement_weights(z: np.ndarray) -> np.ndarray:
    """Weights per dimension: high where the liked films agree and sit away from the catalogue mean,
    low where they disagree. Floor at 0.5 so no dimension is switched off. Mean is 1."""
    if z.shape[0] < 2:
        return np.ones(z.shape[1], dtype=np.float32)
    m = np.abs(z.mean(0))
    s = z.std(0)
    a = m / (1.0 + s)
    w = 0.5 + 0.5 * a / (a.mean() + 1e-9)
    return (w / w.mean()).astype(np.float32)


def weighted_cosine(x: np.ndarray, c: np.ndarray, w: np.ndarray) -> np.ndarray:
    xw = x * w
    num = xw @ c
    den = np.sqrt((xw * x).sum(1)) * np.sqrt((c * w * c).sum()) + 1e-9
    return num / den


def taste_state(cat: Catalog, seed_i: int, liked_i: list[int], rejected_i: list[int], cfg: Settings) -> TasteState:
    L = [seed_i] + [i for i in liked_i if i != seed_i]
    # Seed counts double while the session is young (ADR-0016).
    weights = np.ones(len(L), dtype=np.float32)
    if len(liked_i) <= cfg.seed_boost_until_likes:
        weights[0] = 2.0
    weights /= weights.sum()

    mood_c = weights @ cat.mood[L]
    premise_c = weights @ cat.premise[L]
    mood_w = agreement_weights(cat.mood_z[L])
    premise_w = agreement_weights(cat.premise_z[L])

    hits = np.zeros(len(cat.ids), dtype=np.float32)
    seen_facets: set[int] = set()
    for i in L:
        for f in cat.facets[i]:
            if f in seen_facets:
                continue
            seen_facets.add(f)
            hits[cat.facet_films[f]] += 1.0

    if rejected_i:
        mood_r = cat.mood[rejected_i].mean(0)
        premise_r = cat.premise[rejected_i].mean(0)
    else:
        mood_r = premise_r = None

    return TasteState(mood_c, premise_c, mood_w, premise_w, hits, mood_r, premise_r, len(liked_i), len(rejected_i))


def score_all(cat: Catalog, ts: TasteState, cfg: Settings, rng: np.random.Generator) -> np.ndarray:
    mood_sim = weighted_cosine(cat.mood, ts.mood_c, ts.mood_w)
    premise_sim = weighted_cosine(cat.premise, ts.premise_c, ts.premise_w)
    author_sim = np.clip(ts.author_hits / np.clip(cat.n_facets, 1, None), 0, 1)

    s = cfg.w_mood * mood_sim + cfg.w_premise * premise_sim + cfg.w_author * author_sim

    if ts.mood_r is not None:
        strength = cfg.repulsion * min(1.0, ts.n_rejected / 5.0)   # one left swipe barely counts
        rep = 0.5 * (cat.mood @ ts.mood_r / (np.linalg.norm(ts.mood_r) + 1e-9)) \
            + 0.5 * (cat.premise @ ts.premise_r / (np.linalg.norm(ts.premise_r) + 1e-9))
        s -= strength * rep

    s += cfg.popularity_prior / (1.0 + ts.n_liked / 3.0) * cat.pop_pct   # decays as likes accumulate
    s -= cfg.inferred_mood_penalty * (1.0 - cat.conf)
    s += rng.normal(0.0, cfg.explore_sigma, size=len(s)).astype(np.float32)
    return s.astype(np.float32)


def next_cards(
    cat: Catalog,
    seed_i: int,
    liked_i: list[int],
    rejected_i: list[int],
    shown_i: list[int],
    region_mask: np.ndarray,
    n: int,
    cfg: Settings,
    rng: np.random.Generator,
) -> list[int]:
    """Top-n unseen, available, quality-floored candidates with a diversity penalty against the
    last few shown cards (maximal marginal relevance, greedy)."""
    ts = taste_state(cat, seed_i, liked_i, rejected_i, cfg)
    s = score_all(cat, ts, cfg, rng)

    excluded = np.zeros(len(s), dtype=bool)
    excluded[[seed_i] + shown_i] = True
    s[excluded | ~region_mask | ~cat.quality_ok] = -np.inf

    recent = list(shown_i[-cfg.diversity_window:])
    picked: list[int] = []
    for _ in range(n):
        if recent:
            R = np.array(recent[-cfg.diversity_window:])
            near = np.maximum(cat.mood @ cat.mood[R].T, cat.premise @ cat.premise[R].T).max(1)
            adjusted = s - cfg.diversity_penalty * np.clip(near - 0.6, 0, None) / 0.4
        else:
            adjusted = s
        i = int(np.argmax(adjusted))
        if not np.isfinite(adjusted[i]):
            break
        picked.append(i)
        recent.append(i)
        s[i] = -np.inf
    return picked
