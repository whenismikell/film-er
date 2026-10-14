# ADR-0024: Support the latest major iOS only

- **Status:** accepted
- **Date:** 2026-10-12

## Context
A v1 with no users and a portfolio purpose (ADR-0022) gains nothing from backwards compatibility and loses access to the newest SwiftUI APIs and system design language.

## Decision
Deployment target is the current major iOS release at the time of building. No availability branches for older versions.

## Consequences
- Use the current system materials, transitions and SwiftUI APIs freely.
- Revisit before App Store release if analytics suggest older devices matter.
