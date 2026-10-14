# ADR-0013: No monetisation in v1

- **Status:** accepted
- **Date:** 2026-10-12

## Context
Monetisation decides data licensing (TMDB requires a commercial licence for commercial use), backend budget and whether accounts exist. The owner wants to ship and learn first.

## Decision
v1 is free with no in-app purchases, subscriptions or ads. Monetisation is deferred to a later ADR.

## Consequences
- Film data can be used under TMDB's free non-commercial terms with attribution, for now. Revisit before any paid tier.
- Backend running cost is paid out of pocket; keep the architecture cheap (small instance, aggressive caching).
- No accounts needed. An anonymous per-install identifier is enough for feedback (ADR-0010) and rate limiting.
