# ADR-0008: Only digitally watchable films are suggested; providers are shown, not filtered

- **Status:** accepted
- **Date:** 2026-10-12

## Context
The pick is "the film for tonight". A suggestion the user cannot watch tonight is a dead end. Streaming catalogues differ by country and change weekly.

## Decision
- The candidate pool includes only films that are available to watch on demand somewhere (subscription, rent or buy) in the user's region. Cinema-only releases and films with no digital availability are excluded.
- Each card and the final pick show where the film can be watched. The pool is **not** filtered by the user's own subscriptions in v1.

## Consequences
- The backend needs per-region availability data, refreshed on a schedule. TMDB's watch-provider data (sourced from JustWatch) is the obvious source and carries a JustWatch attribution requirement.
- A region must be known for every session. Source of the region (device locale vs. explicit setting) is an open decision.
- Filtering by the user's own services is a natural v2 feature and does not change the domain model.
