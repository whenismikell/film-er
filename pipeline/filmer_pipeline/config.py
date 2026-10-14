"""Paths and tunables for the film—er pipeline (ADR-0019, ADR-0020)."""
from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
RAW = DATA / "raw"
OUT = DATA / "out"
TMDB_RAW = RAW / "tmdb"
ML_RAW = RAW / "movielens" / "ml-latest"

load_dotenv(ROOT / ".env")

TMDB_API_KEY = os.getenv("TMDB_API_KEY", "").strip()
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://filmer:filmer@localhost:5432/filmer")

# Quality floor at catalogue time (ADR-0014). Deliberately loose; the serving floor is tuned later.
MIN_VOTE_COUNT = int(os.getenv("FILMER_MIN_VOTE_COUNT", "100"))
YEAR_FROM = int(os.getenv("FILMER_YEAR_FROM", "1920"))

# TMDB politeness. Their published limit is ~50 req/s per IP; stay well under it.
TMDB_CONCURRENCY = int(os.getenv("FILMER_TMDB_CONCURRENCY", "16"))
TMDB_RPS = float(os.getenv("FILMER_TMDB_RPS", "30"))

# Features (ADR-0019)
EMBED_MODEL = os.getenv("FILMER_EMBED_MODEL", "BAAI/bge-small-en-v1.5")  # 384 dims, English, permissive licence
MOOD_PCA_DIMS = 128
KNN_K = 20

for _p in (TMDB_RAW, OUT):
    _p.mkdir(parents=True, exist_ok=True)
