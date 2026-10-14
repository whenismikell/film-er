# ADR-0003: The deck adapts after every swipe within a round

- **Status:** accepted
- **Date:** 2026-10-12

## Context
A round could be a fixed list of N films chosen from the seed alone, or it could re-rank the remaining candidates after each verdict. The owner wants suggestions that feel as accurate as a large-scale recommender, and at launch there is no population of users to learn from.

## Decision
The deck is adaptive. After each verdict the remaining candidate pool is re-scored using the seed film **and** the verdicts given so far in this round. The next card is drawn from the re-scored pool.

## Consequences
- Within-session learning is the primary source of "feels smart"; the algorithm design must centre on it (see the similarity ADR when written).
- A round is not a static list; the candidate pool must be larger than the deck size so that re-ranking has something to choose from.
- Requires either fast on-device scoring or a low-latency server call per swipe (or a prefetch-and-rescore hybrid). Latency budget per swipe must be set.
- Harder to test deterministically; seed the random components.
