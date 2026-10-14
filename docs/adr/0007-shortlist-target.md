# ADR-0007: The round runs until the shortlist reaches a target size; left swipes are free

- **Status:** accepted
- **Date:** 2026-10-12
- **Supersedes:** the "deck size = number of cards shown" wording in early notes

## Context
Originally the setting of 15 / 30 / 50 / 100 was understood as the number of cards shown per round. Under that model, films the user has already seen would end up in the shortlist unless a third "seen it" verdict existed. The owner redefined the round instead.

## Decision
The setting is the **shortlist target**: how many *would watch* verdicts a round collects. Left swipes do not count toward anything. Suggestions keep coming until the target is reached. A film the user has already seen is simply swiped left.

## Consequences
- No third gesture needed; two verdicts only.
- The candidate pool is effectively unbounded; the backend must be able to keep producing ranked candidates for a long time (hundreds of swipes) without degrading into noise. Pool size and refill strategy become a backend design concern.
- A left swipe conflates "seen it" and "not my vibe". The adaptive model (ADR-0003) must therefore treat left swipes as **weak** negative evidence and right swipes as **strong** positive evidence, rather than symmetric signals.
- A user may never reach the target (niche seed, picky mood). An early-finish escape hatch is required; its trigger and wording are an open decision.
- A target of 100 right swipes implies a very long session; the UI should show progress toward the target.
