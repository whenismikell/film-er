# ADR-0018: The backend runs on the owner's existing Hetzner dedicated server

- **Status:** accepted
- **Date:** 2026-10-12
- **Amends:** ADR-0004 (restores it to accepted); resolves the review opened by ADR-0017

## Context
ADR-0017 forbids recurring cost. The owner already pays for a Hetzner dedicated server used for other things. Its marginal cost for this project is zero and, unlike free tiers, it does not sleep or get withdrawn.

## Decision
Host the film—er backend (API, Postgres, data pipeline outputs) on the existing Hetzner server, isolated from the server's other workloads (own user, own containers, own Postgres database, own subdomain).

## Consequences
- ADR-0004 stands: catalogue, vectors and scoring can live server-side, and the algorithm can change without an App Store release.
- Session feedback (ADR-0010) posts to this backend; CloudKit is not needed (and would require the developer membership that ADR-0022 defers).
- The server must have HTTPS (reverse proxy + Let's Encrypt), backups of the Postgres database, and a TMDB API key kept server-side only.
- If the Hetzner server is ever retired, the backend must be portable: plain containers, no host-specific services.
