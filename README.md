# film-er

**A swipe app that picks one film for tonight.** Pick a film you are in the mood for, swipe right or left on
suggestions that feel like it, then let a "this or that" showdown narrow your shortlist to a single pick, with
where to stream, rent or buy it in your country.

**Live:** [film-er.michalismikellis.dev](https://film-er.michalismikellis.dev) ·
[web app](https://film-er.michalismikellis.dev/app/) ·
[legacy landing page](https://film-er.michalismikellis.dev/legacy/)

![The landing page's ranking section: a swipe goes to the scorer, which weighs mood, story, and cast and crew](docs/images/landing-ranking.jpg)

## What is in this repository

| Part | What it is | Stack |
|---|---|---|
| [`pipeline/`](pipeline/) | Offline feature pipeline: builds a vector for every film from TMDB metadata, sentence embeddings and the MovieLens Tag Genome, then loads them into Postgres | Python, Polars, DuckDB, sentence-transformers, scikit-learn, uv |
| [`api/`](api/) | The backend: seed search, adaptive sessions, the showdown and feedback, with the taste model recomputed on every swipe | Python, FastAPI, Postgres + pgvector |
| [`ios/`](ios/) | The product: a native iPhone app | Swift 6, SwiftUI, iOS 26, XcodeGen |
| [`web/`](web/) | The landing page, a web replica of the app for the portfolio demo, and the first landing page | Static HTML/CSS/JS; React 19, TypeScript, Vite, Motion |
| [`deploy/`](deploy/) | Docker Compose stack and scripts for the Hetzner server | Docker, nginx, Caddy |
| [`docs/`](docs/) | Design overview, glossary and 27 architecture decision records | Markdown |

## How it works

```
 Mac, offline                         Hetzner server (Docker)                     Clients
 ┌──────────────────────────┐  load  ┌────────────────────────────────┐  HTTPS  ┌──────────────────────┐
 │ pipeline                 │──────▶│ Postgres + pgvector             │         │ iPhone app (SwiftUI) │
 │  TMDB catalogue          │        │  23,480 films, vectors,         │◀───────▶│ web app (React)      │
 │  sentence embeddings     │        │  availability in 139 regions    │         │ landing page         │
 │  Tag Genome + inference  │        │ FastAPI: search, sessions,      │         └──────────────────────┘
 └──────────────────────────┘        │  verdicts, showdown, feedback   │
                                     └────────────────────────────────┘
```

1. **Every film is a vector.** 384 dimensions describe its story (an embedding of its overview, keywords and
   genres) and 128 its mood (MovieLens Tag Genome scores, compressed with PCA; films without them get scores
   inferred from their nearest neighbours). Authorship facets cover directors, writers, composers,
   cinematographers and cast.
2. **Every swipe re-ranks the catalogue.** The taste model is recomputed from scratch on each verdict: a centroid
   of the seed and the films kept, weights for the dimensions those films agree on, a weak push away from the
   films passed, a fading popularity prior, a little exploration, and a penalty on near-duplicates of the last
   cards shown. Mood counts for 55% of a score, story 35%, cast and crew 10%. A round trip takes about 25 ms.
3. **Only watchable films are suggested,** in the user's region, with the streaming, rental and purchase
   options shown on the pick.
4. **The showdown is winner-stays:** the kept film faces the next challenger until one is left.

Calibration anchor: seeded with *Drive* (2011), *Collateral* ranks 4th and *Baby Driver* 10th, while *Only God
Forgives*, by the same director, ranks 1,144th: the mood carries more weight than the name on the poster.

The reasoning behind each choice is written down in [`docs/adr/`](docs/adr/README.md), starting from
[the design overview](docs/README.md).

## Running it locally

Each part has its own README with the full steps. In short:

```bash
# the catalogue (needs a TMDB API key and the MovieLens dataset; see pipeline/README.md)
cd pipeline && uv sync && uv run filmer-pipeline catalogue   # ... genome, embed, infer, load

# the API, against the catalogue in Postgres
cd api && uv sync && uv run uvicorn filmer_api.main:app --reload   # http://127.0.0.1:8000/docs
uv run pytest

# the website (uses the live API by default; FILMER_API=http://localhost:8000 for a local one)
cd web && npm ci && npm run build && npm run preview         # http://localhost:4173

# the iPhone app
cd ios && xcodegen && open Filmer.xcodeproj
```

## Data and credits

This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data by
JustWatch, through TMDB. Mood tags from the MovieLens Tag Genome (Vig, Sen and Riedl, *The Tag Genome*, ACM TiiS
2(3), 2012), GroupLens. TMDB and the Tag Genome are licensed for non-commercial use, which is why the project
runs at no cost and carries no monetisation ([ADR-0013](docs/adr/0013-no-monetisation-v1.md),
[ADR-0017](docs/adr/0017-zero-running-cost.md)). Film posters are loaded from TMDB's image service at runtime
and are not stored in this repository. Tinder is a trademark of Match Group; film-er is not affiliated with it.

## License

The code is released under the [MIT License](LICENSE). The data it uses keeps its own terms: TMDB and the
MovieLens Tag Genome are licensed for non-commercial use (see above).

## Author

Built by Michalis Mikellis · [michalismikellis.dev](https://www.michalismikellis.dev)
