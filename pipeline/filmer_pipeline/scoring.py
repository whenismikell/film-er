"""Similarity primitives shared by validation now and the API later (ADR-0009, ADR-0016).

Block weights follow ADR-0009: mood > premise > authorship.
"""
from __future__ import annotations

import numpy as np

W_MOOD, W_PREMISE, W_AUTHOR = 0.55, 0.35, 0.10


def unit(x: np.ndarray) -> np.ndarray:
    n = np.linalg.norm(x, axis=-1, keepdims=True)
    return x / np.clip(n, 1e-9, None)


def cosine_to(query: np.ndarray, matrix: np.ndarray) -> np.ndarray:
    return unit(matrix) @ unit(query)


def author_sets(row: dict) -> set[str]:
    s = set()
    for key, prefix in (("directors", "d:"), ("writers", "w:"), ("composers", "c:"),
                        ("cinematographers", "p:"), ("cast", "a:")):
        s.update(prefix + n for n in (row.get(key) or []))
    return s


def jaccard(a: set, b: set) -> float:
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def blend(mood_sim: np.ndarray, premise_sim: np.ndarray, author_sim: np.ndarray) -> np.ndarray:
    return W_MOOD * mood_sim + W_PREMISE * premise_sim + W_AUTHOR * author_sim
