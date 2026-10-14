# ADR-0014: Catalogue is feature films in any language, with a quality floor

- **Status:** accepted
- **Date:** 2026-10-12

## Context
A wider catalogue finds more "same vibe" matches but also floods the deck with unknown or low-quality titles the user must reject by hand.

## Decision
- Feature films only. No TV series, shorts or documentaries-as-series in v1.
- Any original language.
- A tunable server-side quality floor (minimum vote count and minimum rating on the source data, with a popularity component) excludes obscure or poorly received titles. Initial values set during backend implementation and adjusted from feedback.
- Combined with ADR-0008: a film must also have digital availability in the session's region.

## Consequences
- "Tonight's film" stays a film; the showdown compares like with like.
- Foreign-language cinema is in scope, so cards must show original title, localised title and language clearly.
- The floor is a lever, not a constant; it will likely vary by region (smaller regions need a lower floor).
