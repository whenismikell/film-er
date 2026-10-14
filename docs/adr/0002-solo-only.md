# ADR-0002: Solo use only in v1

- **Status:** accepted
- **Date:** 2026-10-12

## Context
The "Tinder for films" framing invites a two-person matching mode (mutual yeses). The owner's description is of one person choosing a film for themselves.

## Decision
v1 is single-user. One person, one phone. The shortlist and the showdown belong to that person alone. No accounts, no matching between people.

## Consequences
- No identity, sync or presence infrastructure is needed for the core loop.
- Pass-the-phone or remote couples mode is deferred; if added, it needs its own ADR and will change the meaning of *shortlist* (mutual vs. individual).
