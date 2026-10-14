# ADR-0011: Early finish is always available and nudged after a reject streak

- **Status:** accepted
- **Date:** 2026-10-12

## Context
Under ADR-0007 a round ends only when the shortlist target is reached. A niche seed or a picky mood can leave the user stuck far from the target.

## Decision
- A "Go to showdown" action is visible as soon as the shortlist holds 2 or more films.
- After a long unbroken streak of rejects (initial value: 20, tunable) the app shows a soft, dismissible nudge offering the showdown with the shortlist so far.
- With a shortlist of exactly 1 the action reads "Watch this" and skips the showdown (ADR-0006).

## Consequences
- A shortlist of 0 never reaches the showdown; with 0 the only exits are keep swiping or change seed.
- The streak counter is also a useful telemetry signal for algorithm quality (ADR-0010).
