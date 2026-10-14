# film—er pipeline

Offline feature pipeline (ADR-0019, ADR-0020). Runs on a Mac in minutes to an hour; output loads into Postgres + pgvector.

```
cp .env.example .env            # add TMDB_API_KEY
uv sync
uv run filmer-pipeline catalogue   # TMDB discover + details  (~35k films, ~15-20 min)
uv run filmer-pipeline genome      # MovieLens Tag Genome join (needs data/raw/movielens/ml-latest)
uv run filmer-pipeline embed       # sentence embeddings, premise block
uv run filmer-pipeline infer       # genome inference + PCA, mood block
uv run filmer-pipeline validate    # Drive (2011) anchor check
docker compose up -d && uv run filmer-pipeline load
```

MovieLens: https://files.grouplens.org/datasets/movielens/ml-latest.zip unzipped into `data/raw/movielens/`.
Tag Genome citation: Vig, Sen, Riedl 2012, *The Tag Genome*, ACM TiiS 2(3). Research/non-commercial licence (ADR-0013, ADR-0017).
TMDB: this product uses the TMDB API but is not endorsed or certified by TMDB.

## Phase 1 results (2026-10-12)

| Step | Result |
|---|---|
| catalogue | 23,480 films with ≥100 votes, 1920–2026, 139 regions, 4.29M availability rows; 22,928 watchable digitally somewhere |
| genome | 16,353 films with real Tag Genome; 13,427 of them in the catalogue |
| embed | 23,480 × 384 (bge-small-en-v1.5, Apple GPU, ~2 min). Title excluded from the text to avoid lexical leakage |
| infer | 10,053 films got inferred mood (k=20); PCA 128 dims keeps 81% of genome variance |
| load | 775 MB Postgres + pgvector, ~70 s |

Drive (2011) anchor, blend 0.55 mood / 0.35 premise / 0.10 authorship, rank out of 23,480:
Collateral #4 · Baby Driver #10 · Nightcrawler #28 · Only God Forgives #1144 (same director, correctly not dominant).
Mood neighbours: No Country for Old Men, Reservoir Dogs, A Bittersweet Life, Heat, Collateral, Thief, Sicario.

Tuning notes for the serving scorer (ADR-0016): discount candidates with `mood_conf < 1` slightly (inferred-mood obscurities such as *Sushi Girl* reach the blend top 10 without it), and let the popularity prior do the rest early in a round.
