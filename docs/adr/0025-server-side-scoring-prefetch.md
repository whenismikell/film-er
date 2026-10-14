# ADR-0025: Scoring runs on the server; the app holds a prefetched queue of cards

- **Status:** accepted (owner deferred; chosen as the default by the design session, reversible)
- **Date:** 2026-10-12

## Context
With a server available (ADR-0018), per-swipe scoring (ADR-0016) could run there or on the device from a downloaded index. The owner chose to build first and decide publishing later; a default is needed to build against.

## Decision
- The server owns the session's taste state and the candidate pool. After each verdict the app posts it and receives the next **N prefetched cards** (initial N = 6), already ranked, with front and back card data.
- The app shows cards from its local queue, so swiping never waits on the network. When the queue drops below a threshold (e.g. 3) it requests more.
- Verdicts are sent immediately but may be batched when offline briefly; the server applies them in order.

## Consequences
- Algorithm changes are server-only (the reason ADR-0004 exists).
- Connectivity is required to start and continue a session; a clear offline state is needed in the UI.
- A prefetched card may become "stale" (scored before the latest verdicts). Accept this for N ≤ 6; the server re-ranks the pool on every request anyway.
- If offline capability is wanted later, an on-device scorer can reuse the same vectors (ADR-0016 is location-agnostic).
