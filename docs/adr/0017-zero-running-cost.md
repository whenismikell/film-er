# ADR-0017: Zero recurring cost is a hard constraint for v1

- **Status:** accepted
- **Date:** 2026-10-12

## Context
The owner stated that the sophisticated algorithm must be delivered without spending anything. v1 has no revenue (ADR-0013).

## Decision
v1 must run with **no recurring cost**: no paid hosting, no paid APIs, no paid model calls at runtime or in the data pipeline.

Known exception: the Apple Developer Program membership, required to publish on the App Store at all, is outside this constraint.

## Consequences
- ADR-0004 (own backend) was briefly under review; resolved by ADR-0018 (owner's existing Hetzner server, zero marginal cost).
- Film data: TMDB's free API (non-commercial, attribution required) is the catalogue, posters, keywords and watch-provider source. Fits ADR-0013; must be revisited before any monetisation.
- Feature extraction must use free inputs (TMDB metadata, public datasets such as MovieLens Tag Genome under its research licence) and free compute (open-weights models run on the owner's own Mac). Time is spent instead of money.
- Session feedback (ADR-0010) posts to the owned backend (ADR-0018). CloudKit was rejected because it needs the paid developer membership (ADR-0022).
