# film—er · design overview

*"Tinder for films": pick a seed film, swipe through suggestions that feel like it, then duel the ones you'd watch until one is left for tonight.*

Decisions are recorded in [`adr/`](adr/README.md). Vocabulary is in [`GLOSSARY.md`](GLOSSARY.md). This page is the map.

## 1. The product in one paragraph
A native iPhone app (ADR-0001), used solo (ADR-0002). The user searches for one **seed film** (ADR-0015). The app shows poster-first **cards** (ADR-0023). Swipe left to reject, right to shortlist. Left swipes are free and unlimited; the **round** ends when the **shortlist** reaches the user's target of 15 / 30 / 50 / 100 (ADR-0007), or earlier if the user chooses (ADR-0011). Then the **showdown**: two shortlisted films side by side, "would you rather watch this or that", winner stays (ADR-0006), until one **pick** remains. Only films that can be streamed, rented or bought in the user's region are ever suggested (ADR-0008, ADR-0012). Each session starts fresh (ADR-0005). Nothing is monetised and nothing costs money to run (ADR-0013, ADR-0017).

## 2. Domain model

```
Session
├── seed: Film
├── shortlistTarget: 15 | 30 | 50 | 100
├── region: CountryCode
├── round: Round
│     ├── verdicts: [Verdict]          // ordered; (film, left|right, timestamp)
│     ├── shortlist: [Film]            // derived: films with a right verdict
│     ├── rejectStreak: Int            // derived: consecutive lefts at the tail
│     └── tasteState                   // server-side, derived from seed + verdicts (ADR-0016)
├── showdown: Showdown?
│     ├── champion: Film
│     ├── challengers: [Film]          // shuffled shortlist minus champion
│     └── eliminated: [Film]
├── pick: Film?
└── feedback: Feedback?                // stars 1-5, freeText?, sent with the trace (ADR-0010)

Film
├── tmdbId, title, originalTitle, originalLanguage, year, runtime
├── posterPath, overview, genres, director, topCast
├── rating, voteCount, popularity          // quality floor inputs (ADR-0014)
├── availability: [Region: [Provider]]     // on-demand only (ADR-0008)
└── vector                                 // premise block + mood block + authorship facets (ADR-0019)
```

### Session state machine
```
 ChoosingSeed ──seed chosen──▶ Swiping ──shortlist == target──▶ Showdown ──one left──▶ Pick ──▶ (Feedback) ──▶ ChoosingSeed
                                  │                                  ▲
                                  ├──early finish, shortlist ≥ 2─────┘
                                  └──early finish, shortlist == 1────────────────────▶ Pick
```
Invariants: a round never ends with an empty shortlist; a film appears at most once per round; the seed itself is never a candidate.

## 3. The algorithm (ADR-0009, ADR-0016, ADR-0019)
1. **Film vectors** are built offline on the owner's Mac for free: a sentence embedding of TMDB overview + keywords + genres (premise block), MovieLens Tag Genome scores or k-NN-inferred scores (mood block), and sparse authorship facets.
2. **Taste state** is recomputed from scratch after every right swipe: centroid of liked films, **agreement weights** that emphasise the dimensions the liked films share, and a weak repulsion from rejects (rejects also mean "already seen").
3. **Score** every pool candidate = weighted per-dimension similarity to the centroid, minus repulsion, plus a decaying popularity prior and a small exploration term. Mood weighs more than premise, premise more than authorship.
4. **Diversity**: penalise near-duplicates of the last few cards shown.
5. **Serve** the top N as a prefetched queue (ADR-0025). Nothing learned is shown to the user (ADR-0021).

Calibration anchor: seed *Drive* → *Nightcrawler* (mood) and *Baby Driver* (premise) are both good; *Only God Forgives* (same director) should not dominate.

## 4. Architecture (ADR-0004, ADR-0018, ADR-0020, ADR-0025)
```
 iPhone (Swift/SwiftUI)                 Hetzner server (containers)                 Owner's Mac (offline)
 ┌──────────────────────┐   HTTPS   ┌─────────────────────────────┐   load   ┌───────────────────────────┐
 │ seed search          │◀────────▶│ FastAPI                      │◀────────│ Python pipeline           │
 │ card queue + swipes  │          │  /search  /session  /verdict │         │  TMDB dump + Tag Genome   │
 │ showdown, pick       │          │  /feedback                   │         │  embeddings, PCA, k-NN    │
 │ settings (target,    │          │ Postgres + pgvector          │         │  → vectors + metadata     │
 │  region)             │          │  films, vectors, availability│         └───────────────────────────┘
 └──────────────────────┘          │  sessions, feedback          │
         ▲ posters                 └──────────────┬──────────────┘
         └────────────────── TMDB image CDN       │ nightly: availability refresh via TMDB (key server-side)
```
Costs: none beyond what already exists. TMDB free tier (non-commercial, attribution) and Tag Genome (research licence) both must be re-licensed before any monetisation.

## 5. Settled by default, easy to change
- Prefetch queue size 6; reject-streak nudge at 20 (client); seed weight ×2 until 3 likes; repulsion 0.2 scaled by min(1, rejects/5); popularity prior 0.15 decaying with likes; inferred-mood penalty 0.05; exploration σ 0.02; diversity penalty 0.3 over the last 3 cards; serving floor rating ≥ 5.0; Tag Genome PCA to 128 dims; k = 20 for tag inference. All in `api/filmer_api/config.py`.
- Feedback sheet shown at most every third completed session.
- Anonymous per-install UUID identifies sessions; no accounts.

## 6. Still open (deferred by the owner)
- Portfolio demo format: video in a CSS phone frame vs. interactive simulator embed (ADR-0022).
- App Store publishing and the developer membership (ADR-0022).
- Monetisation and the resulting data re-licensing (ADR-0013).
- Product name rendering: "film—er" with an em dash is fine as a display name; check App Store Connect accepts it in the app name field, keep the bundle identifier ASCII.

## 7. Suggested build order
1. ~~Pipeline~~ **Done 2026-10-12** (`pipeline/`, results in its README): 23,480 films, vectors and availability in Postgres; Drive anchor validated.
2. ~~API~~ **Done 2026-10-14** (`api/`): search, sessions, verdicts with the ADR-0016 scorer, early finish, showdown, feedback. 11 tests; ~25 ms per verdict.
3. ~~App~~ **Done 2026-10-15** (`ios/`, SwiftUI, XcodeGen project): morphing title, Spotlight-free top search, swipe deck with flip cards and tap hint, fixed-slot showdown with intro and collisions, ambient pick screen with confetti, OKLCH brand pills, settings. Tested on an iPhone 16 (iOS 27) against the Hetzner backend.
4. ~~Portfolio demo~~ **Web replica done 2026-10-28** (`web/`, React + Vite + Motion, ADR-0026): same backend, every screen replicated, served by nginx on the server at port 8080 inside a CSS iPhone frame. Publishing decisions still open.
5. ~~Landing page~~ **Done 2026-11-29** (`web/site`, ADR-0027): a static landing page at https://film-er.michalismikellis.dev with the steps as working demos; the app moved to `/app/`, the first page to `/legacy/`.

Naming: since 2026-10-28 all product copy (web, iOS, bundle display name, page title) writes the name **film-er** with a plain hyphen, matching the logo. The em-dash spelling survives only in these design docs and the repo history.

## 8. Outstanding before release
- App icon: done 2026-10-28 (flat 1024px PNG cropped from the logo artwork). Optional: rebuild it as a layered Icon Composer `.icon` for the iOS 26 glass treatment.
- HTTPS domain for the API, then remove `NSAllowsArbitraryLoads` from `ios/project.yml`.
- Hetzner Cloud Firewall rule for TCP 8010 can be dropped once the API sits behind Caddy on 443.
- TMDB and Tag Genome licensing if the app is ever monetised (ADR-0013, ADR-0017).
- Nightly availability refresh (ADR-0008) is manual: re-run the pipeline `catalogue` step and `deploy/load-remote.sh`.
