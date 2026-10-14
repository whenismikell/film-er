# ADR-0010: Collect a rating and free-text feedback on the suggestions after a session

- **Status:** accepted
- **Date:** 2026-10-12

## Context
There is no population of users to learn from at launch, and sessions carry no memory (ADR-0005). The owner still needs a way to find out whether the suggestions were good and why not.

## Decision
After the pick (or on early finish) the app may show a feedback sheet: a 1-5 star rating of the suggestion quality for this session plus an optional free-text field. The feedback is sent to the backend together with the anonymised session trace (seed, verdicts in order, shortlist, duel results, pick).

## Consequences
- This is product telemetry about the algorithm, not a user profile; it does not contradict ADR-0005.
- Frequency must be throttled (e.g. not every session) to avoid annoyance; exact cadence is a UX decision.
- Needs a privacy disclosure in the App Store listing (anonymised usage data).
- Gives a labelled dataset for offline evaluation of algorithm changes.
