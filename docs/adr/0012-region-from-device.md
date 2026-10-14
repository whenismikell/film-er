# ADR-0012: Region defaults to the device region and can be overridden in settings

- **Status:** accepted
- **Date:** 2026-10-12

## Context
Availability (ADR-0008) is per country. Most users watch where their phone says they are; some do not.

## Decision
Use the iPhone's region setting as the default. Expose a "Region" row in settings to override it. The region is sent with every candidate request.

## Consequences
- No onboarding step.
- The backend must support every region it has availability data for and fall back gracefully (e.g. to a global "any digital availability" view) for regions with thin data.
