# ADR-0015: A session has exactly one seed film

- **Status:** accepted
- **Date:** 2026-10-12

## Context
Multi-seed ("something like X and Y") captures intent better but complicates the seed picker and the starting vector.

## Decision
Exactly one seed per session. The seed is chosen by title search.

## Consequences
- The starting preference is the seed's own feature vector; nothing to blend.
- Explicit steering (mood chips, free text) is not in v1. The swipes are the steering (ADR-0016).
