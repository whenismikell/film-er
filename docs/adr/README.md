# Architecture Decision Records

| # | Title | Status |
|---|---|---|
| [0001](0001-native-ios-swiftui.md) | Native iPhone app built with SwiftUI | accepted |
| [0002](0002-solo-only.md) | Solo use only in v1 | accepted |
| [0003](0003-adaptive-deck.md) | The deck adapts after every swipe within a round | accepted |
| [0004](0004-own-backend.md) | Catalogue and similarity live on a backend we own | accepted (amended by 0018) |
| [0005](0005-arcade-sessions.md) | Every session starts fresh ("arcade" model) | accepted |
| [0006](0006-winner-stays-showdown.md) | Showdown is "winner stays" | accepted |
| [0007](0007-shortlist-target.md) | Round runs until the shortlist reaches a target size; left swipes are free | accepted |
| [0008](0008-availability-digital-only.md) | Only digitally watchable films are suggested; providers shown, not filtered | accepted |
| [0009](0009-similarity-weighting.md) | "Same vibe" blends mood/aesthetic with premise; authorship secondary | accepted |
| [0010](0010-session-feedback.md) | Collect a rating and free-text feedback after a session | accepted |
| [0011](0011-early-finish.md) | Early finish always available, nudged after a reject streak | accepted |
| [0012](0012-region-from-device.md) | Region defaults to device region, overridable in settings | accepted |
| [0013](0013-no-monetisation-v1.md) | No monetisation in v1 | accepted |
| [0014](0014-catalogue-scope.md) | Catalogue is feature films, any language, with a quality floor | accepted |
| [0015](0015-single-seed.md) | A session has exactly one seed film | accepted |
| [0016](0016-commonality-learning.md) | Adaptive model learns what right-swiped films have in common, recomputed per right swipe | accepted |
| [0017](0017-zero-running-cost.md) | Zero recurring cost is a hard constraint for v1 | accepted |
| [0018](0018-hetzner-host.md) | Backend runs on the owner's existing Hetzner server | accepted |
| [0019](0019-features-embeddings-tag-genome.md) | Film vectors from open-source embeddings + Tag Genome, with tag inference | accepted |
| [0020](0020-python-postgres-pgvector.md) | Backend and pipeline in Python; Postgres + pgvector | accepted |
| [0021](0021-no-explanations-shown.md) | The learned taste is never shown to the user | accepted |
| [0022](0022-publishing-deferred-portfolio-first.md) | Publishing deferred; first deliverable is a portfolio demo | accepted |
| [0023](0023-poster-first-card.md) | Cards are poster-first; tap flips to details | accepted |
| [0024](0024-latest-ios-only.md) | Support the latest major iOS only | accepted |
| [0025](0025-server-side-scoring-prefetch.md) | Scoring on the server; app holds a prefetched queue | accepted (default, reversible) |
| [0026](0026-web-demo.md) | Web replica of the app for the portfolio, hosted on the Hetzner server | accepted |
| [0027](0027-landing-at-root.md) | Static landing page at the site root; web app at /app/, first page at /legacy/ | accepted |
