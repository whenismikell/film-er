"""Mood block (ADR-0019): Tag Genome where available, k-NN inference in premise space elsewhere,
then PCA to a compact scoring vector.

Output: mood_full.npy float16[N,1128] (facet lookup), mood_pca.npy float32[N,128] (scoring),
mood_conf.npy float32[N] (1.0 = real genome, <1 = inferred, value = mean neighbour similarity),
mood_pca_components.npz (to project new films later).
"""
from __future__ import annotations

import numpy as np
from sklearn.decomposition import PCA

from . import config
from .embed import IDS_PATH, PREMISE_PATH
from .movielens import GENOME_PATH

MOOD_FULL_PATH = config.OUT / "mood_full.npy"
MOOD_PCA_PATH = config.OUT / "mood_pca.npy"
MOOD_CONF_PATH = config.OUT / "mood_conf.npy"
PCA_PATH = config.OUT / "mood_pca_components.npz"


def run_infer(k: int = config.KNN_K, chunk: int = 1024) -> None:
    ids = np.load(IDS_PATH)
    premise = np.load(PREMISE_PATH)
    g = np.load(GENOME_PATH)
    g_ids, g_mat = g["tmdb_ids"], g["matrix"]

    pos = {t: i for i, t in enumerate(g_ids)}
    covered_idx = np.array([i for i, t in enumerate(ids) if t in pos], dtype=np.int64)
    genome_rows = np.array([pos[ids[i]] for i in covered_idx], dtype=np.int64)
    uncovered_idx = np.setdiff1d(np.arange(len(ids)), covered_idx)

    mood = np.zeros((len(ids), g_mat.shape[1]), dtype=np.float32)
    conf = np.zeros(len(ids), dtype=np.float32)
    mood[covered_idx] = g_mat[genome_rows]
    conf[covered_idx] = 1.0

    ref = premise[covered_idx]           # [C,384], already unit-norm
    ref_mood = mood[covered_idx]         # [C,1128]
    for s in range(0, len(uncovered_idx), chunk):
        block = uncovered_idx[s : s + chunk]
        sims = premise[block] @ ref.T    # [b,C] cosine
        top = np.argpartition(-sims, k, axis=1)[:, :k]
        top_sims = np.take_along_axis(sims, top, axis=1)
        w = np.clip(top_sims, 1e-3, None)
        w = w / w.sum(axis=1, keepdims=True)
        mood[block] = np.einsum("bk,bkd->bd", w, ref_mood[top])
        conf[block] = np.clip(top_sims.mean(axis=1), 0.0, 0.99)

    pca = PCA(n_components=config.MOOD_PCA_DIMS, random_state=0).fit(ref_mood)
    mood_pca = pca.transform(mood).astype(np.float32)

    np.save(MOOD_FULL_PATH, mood.astype(np.float16))
    np.save(MOOD_PCA_PATH, mood_pca)
    np.save(MOOD_CONF_PATH, conf)
    np.savez(PCA_PATH, components=pca.components_, mean=pca.mean_)
    print(
        f"mood: {len(covered_idx)} real genome, {len(uncovered_idx)} inferred (k={k}); "
        f"PCA {config.MOOD_PCA_DIMS} dims explains {pca.explained_variance_ratio_.sum():.1%} -> {MOOD_PCA_PATH}"
    )
