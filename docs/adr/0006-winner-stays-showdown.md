# ADR-0006: Showdown is "winner stays"

- **Status:** accepted
- **Date:** 2026-10-12

## Context
The shortlist must be reduced to one film through side-by-side "this or that" duels. Options were a single-elimination bracket (needs byes for odd counts, shows a tree) or a linear winner-stays sequence.

## Decision
Winner stays. The first two shortlist films duel; the winner faces the next shortlist film; the loser is out. Continue until no challengers remain. The last winner is the pick.

Edge cases:
- Shortlist of 1: skip the showdown, that film is the pick.
- Shortlist of 0 cannot happen under ADR-0007 (the round only ends when the target is reached), except via an early-finish escape hatch, which is a separate decision.

## Consequences
- Exactly N-1 duels for N films; no byes, no bracket UI.
- Order matters slightly (a film that appears late faces a battle-hardened champion); shuffle the shortlist before the showdown so position is not an artefact of swipe order.
- Simple state: `champion`, `challengers`, `eliminated`.
