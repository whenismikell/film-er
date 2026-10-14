"""Unit tests for the ADR-0016 scorer on a synthetic catalogue (no database)."""
import numpy as np
import pytest

from filmer_api.catalog import Catalog
from filmer_api.config import Settings
from filmer_api.scorer import agreement_weights, next_cards, taste_state, weighted_cosine


def make_catalog(n=200, dm=8, dp=6, seed=0) -> Catalog:
    rng = np.random.default_rng(seed)
    mood = rng.normal(size=(n, dm)).astype(np.float32)
    premise = rng.normal(size=(n, dp)).astype(np.float32)
    unit = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
    z = lambda x: (x - x.mean(0)) / x.std(0)
    facets = [[i % 10] for i in range(n)]            # 10 "directors", 20 films each
    facet_films = {f: np.array([i for i in range(n) if i % 10 == f]) for f in range(10)}
    return Catalog(
        ids=np.arange(1000, 1000 + n), idx={1000 + i: i for i in range(n)},
        mood=unit(mood), premise=unit(premise), mood_z=z(mood), premise_z=z(premise),
        conf=np.ones(n, dtype=np.float32), pop_pct=rng.uniform(size=n).astype(np.float32),
        quality_ok=np.ones(n, dtype=bool), facets=facets, facet_films=facet_films,
        n_facets=np.ones(n, dtype=np.int64),
    )


def test_agreement_weights_prefer_dimensions_liked_films_share():
    z = np.array([[3.0, 0.1, -2.0], [3.1, -0.2, 2.0], [2.9, 0.0, 0.0]])  # agree on d0, disagree on d2
    w = agreement_weights(z)
    assert w[0] > w[1] > w[2] or w[0] > w[2]
    assert abs(w.mean() - 1) < 1e-6 and w.min() >= 0.5 * w.max() / 2


def test_single_liked_film_gives_uniform_weights():
    assert np.allclose(agreement_weights(np.array([[1.0, 2.0, 3.0]])), 1.0)


def test_weighted_cosine_reduces_to_cosine_with_unit_weights():
    rng = np.random.default_rng(1)
    x, c = rng.normal(size=(5, 4)), rng.normal(size=4)
    expected = (x @ c) / (np.linalg.norm(x, axis=1) * np.linalg.norm(c))
    assert np.allclose(weighted_cosine(x, c, np.ones(4)), expected, atol=1e-6)


def test_next_cards_excludes_seed_shown_and_unavailable():
    cat = make_catalog()
    cfg = Settings(explore_sigma=0.0)
    mask = np.ones(len(cat.ids), dtype=bool)
    mask[:50] = False
    picked = next_cards(cat, seed_i=60, liked_i=[], rejected_i=[], shown_i=[61, 62], region_mask=mask, n=6, cfg=cfg,
                        rng=np.random.default_rng(0))
    assert len(picked) == 6 and len(set(picked)) == 6
    assert not ({60, 61, 62} & set(picked)) and min(picked) >= 50


def test_deterministic_for_same_rng_seed():
    cat = make_catalog()
    cfg = Settings()
    args = dict(seed_i=3, liked_i=[10, 20], rejected_i=[30], shown_i=[10, 20, 30], region_mask=np.ones(200, bool), n=6, cfg=cfg)
    a = next_cards(cat, **args, rng=np.random.default_rng([7, 3]))
    b = next_cards(cat, **args, rng=np.random.default_rng([7, 3]))
    assert a == b


def test_right_swipes_pull_the_centroid_toward_liked_films():
    cat = make_catalog()
    cfg = Settings(explore_sigma=0.0)
    before = taste_state(cat, 0, [], [], cfg)
    after = taste_state(cat, 0, [5, 6, 7], [], cfg)
    liked_mean = cat.mood[[5, 6, 7]].mean(0)
    assert np.dot(after.mood_c, liked_mean) > np.dot(before.mood_c, liked_mean)
    assert after.author_hits[cat.facet_films[5 % 10]].min() >= 1


def test_single_reject_barely_moves_scores():
    cat = make_catalog()
    cfg = Settings(explore_sigma=0.0)
    from filmer_api.scorer import score_all
    rng = np.random.default_rng(0)
    s0 = score_all(cat, taste_state(cat, 0, [1, 2], [], cfg), cfg, rng)
    s1 = score_all(cat, taste_state(cat, 0, [1, 2], [3], cfg), cfg, rng)
    assert np.abs(s1 - s0).max() < cfg.repulsion * 0.25 + 1e-6
