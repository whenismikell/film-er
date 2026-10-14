# ADR-0023: Cards are poster-first; tap flips to details

- **Status:** accepted
- **Date:** 2026-10-12

## Context
Rounds can be long (ADR-0007). Information density on the card trades swipe speed against informed verdicts.

## Decision
The front of a card shows: poster, title (localised, with original title when different), year, runtime, a rating badge and the provider logos for the session's region (ADR-0008). A tap flips the card to the back: synopsis, director, top cast, genres. Swiping works from either side.

## Consequences
- Fast gut-feel swiping by default, detail on demand.
- The backend must deliver everything on the front for the whole prefetched queue in one response; back-of-card data can arrive in the same payload (it is small text).
- Poster images are the bandwidth cost; prefetch the next few posters.
