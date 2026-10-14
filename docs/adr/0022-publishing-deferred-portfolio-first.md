# ADR-0022: Publishing is deferred; the first deliverable is a portfolio demo of the native app

- **Status:** accepted
- **Date:** 2026-10-12

## Context
The Apple Developer Program membership is needed for the App Store and for TestFlight. The owner wants to design and build now, decide on publishing later, and meanwhile show the app on their portfolio website inside an iPhone frame, without giving up the native implementation.

## Decision
- Build the app as a native iOS app (ADR-0001) runnable on the simulator and on the owner's own device with a free Apple ID.
- The first public surface is the owner's portfolio page, showing the app inside an iPhone frame. The format of that demo (screen recording in a CSS phone frame, interactive emulation via a simulator-streaming service, or both) is deferred: the owner wants to build first and decide at publishing time.
- App Store submission, TestFlight and anything needing the paid membership are deferred to a later ADR.

## Consequences
- Nothing in the architecture may depend on paid Apple services (CloudKit, push notifications, Sign in with Apple).
- The backend (ADR-0018) must be reachable from the public internet for the demo.
- TMDB free-tier use for a portfolio demo is non-commercial and acceptable with attribution.
