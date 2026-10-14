# ADR-0005: Every session starts fresh ("arcade" model)

- **Status:** accepted
- **Date:** 2026-10-12

## Context
A reject could mean "never show me this again" or only "not in this round". Persisting verdicts across sessions would let the app build a long-term taste profile but also makes the catalogue shrink and the behaviour harder to reason about.

## Decision
A session is self-contained. Verdicts apply only inside the round they were given in. A film rejected for one seed may resurface in a later session, including for the same seed.

## Consequences
- No long-term taste profile in v1; adaptation (ADR-0003) is purely within-session.
- The user's data footprint is tiny; privacy story is simple.
- Repetition across sessions is expected and acceptable; mild randomisation keeps identical seeds from producing identical decks.
- Any later "remember what I've seen / rejected" feature supersedes this ADR.
