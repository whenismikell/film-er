# ADR-0021: The learned taste is never shown to the user

- **Status:** accepted
- **Date:** 2026-10-12

## Context
ADR-0016 produces explicit agreement facets that could be shown ("slow-burn · neon nights · lone protagonist").

## Decision
The app shows no explanation of what it has learned, during the round or on the pick screen. The experience stays a pure swipe feed.

## Consequences
- Facets remain in the session trace for telemetry and offline debugging (ADR-0010).
- No UI work for explanations; the card is poster-first.
- Can be reversed by a later ADR without model changes.
