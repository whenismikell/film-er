# ADR-0004: Catalogue and similarity live on a backend we own

- **Status:** accepted (amended by ADR-0018: hosted on the existing Hetzner server)
- **Date:** 2026-10-12

## Context
The recommendation logic could run fully on device from a shipped index, lean on a third party's "similar films" endpoint, or run on a server the owner controls. The owner wants to keep improving the algorithm's accuracy over time.

## Decision
Run a backend owned by the project. It holds the film catalogue, per-film feature vectors and the similarity/scoring logic. The iOS app is a native client of that backend.

## Consequences
- Algorithm changes ship without an App Store release.
- Hosting cost and an operational surface (uptime, keys, rate limits) exist from day one.
- The app needs a defined offline/degraded behaviour.
- Third-party film data (metadata, posters, availability) is fetched and cached server-side, so licensing and attribution are handled in one place.
- Stack for the backend is a separate decision.
