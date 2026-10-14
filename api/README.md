# film—er API

FastAPI service implementing the session loop (ADR-0005, 0006, 0007, 0011, 0025) and the adaptive scorer (ADR-0016) over the catalogue the pipeline loads into Postgres + pgvector.

```
cp .env.example .env         # DATABASE_URL
uv sync
uv run uvicorn filmer_api.main:app --reload     # http://127.0.0.1:8000/docs
uv run pytest                                   # unit tests always; flow tests when the DB is reachable
```

The catalogue (~50 MB of vectors) is loaded into memory at startup; a verdict round-trip including card data is ~25 ms locally.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | liveness + film count |
| GET | `/search?q=&limit=` | seed picker: trigram title search, prefix matches first |
| GET | `/films/{tmdb_id}?region=` | one card |
| POST | `/sessions` | `{seed_tmdb_id, target: 15\|30\|50\|100, region, install_id?}` → session + first queue |
| GET | `/sessions/{id}` | current state; tops the queue up |
| POST | `/sessions/{id}/verdicts` | `{tmdb_id, verdict: left\|right}` → state + refilled queue. Idempotent per film. 400 if the film was never shown. 409 after the round ends |
| POST | `/sessions/{id}/finish` | early finish (ADR-0011). Shortlist of 1 → `done` with that pick; ≥2 → `showdown`; 0 → 409 |
| POST | `/sessions/{id}/showdown` | `{duels: [{winner, loser}], pick}`; exactly N−1 duels over the shortlist (ADR-0006) → `done` |
| POST | `/sessions/{id}/feedback` | `{stars 1-5, text?}` (ADR-0010) |

`session` in every response: `id, seed, target, region, status (swiping|showdown|done), shortlist, shortlist_count, reject_streak, swipes, pick`.
`cards` is the app's queue: the cards shown but not yet judged plus new ones, up to `queue_size` (6). Empty once the round is over.

## Scorer (filmer_api/scorer.py)

Recomputed from scratch per request: centroid of seed + right swipes (seed ×2 until 3 likes), per-dimension agreement weights, authorship hits, weak repulsion from left swipes scaled by how many there are, decaying popularity prior, inferred-mood penalty, Gaussian exploration seeded by `(session.rng_seed, step)`, and a greedy diversity penalty against the last 3 shown cards. Tunables live in `config.py` and can be set by environment variable.

Serving floor: `vote_average >= 5.0`, `vote_count >= 100`, available on demand in the session's region.
