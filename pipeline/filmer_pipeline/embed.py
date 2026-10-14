"""Premise block (ADR-0019): sentence embedding of composed TMDB text, L2-normalised."""
from __future__ import annotations

import numpy as np
import polars as pl

from . import config
from .catalogue import load_meta

IDS_PATH = config.OUT / "ids.npy"
PREMISE_PATH = config.OUT / "premise.npy"


def compose_text(row: dict) -> str:
    # No title: a title like "Drive" would make the embedding match on the word, not the story.
    parts = [f"A {row['year'] // 10 * 10}s film."]
    if row["tagline"]:
        parts.append(row["tagline"])
    if row["overview"]:
        parts.append(row["overview"])
    if row["genres"]:
        parts.append("Genres: " + ", ".join(row["genres"]) + ".")
    if row["keywords"]:
        parts.append("Themes: " + ", ".join(row["keywords"][:30]) + ".")
    return " ".join(parts)


def run_embed(batch_size: int = 64) -> None:
    import torch
    from sentence_transformers import SentenceTransformer

    meta = load_meta()
    texts = [compose_text(r) for r in meta.iter_rows(named=True)]
    device = "mps" if torch.backends.mps.is_available() else "cpu"
    model = SentenceTransformer(config.EMBED_MODEL, device=device)
    vecs = model.encode(
        texts, batch_size=batch_size, normalize_embeddings=True, show_progress_bar=True, convert_to_numpy=True
    ).astype(np.float32)
    np.save(IDS_PATH, meta["tmdb_id"].to_numpy().astype(np.int64))
    np.save(PREMISE_PATH, vecs)
    print(f"premise: {vecs.shape} via {config.EMBED_MODEL} on {device} -> {PREMISE_PATH}")
