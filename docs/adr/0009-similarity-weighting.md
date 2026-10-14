# ADR-0009: "Same vibe" blends mood/aesthetic with premise; authorship is secondary

- **Status:** accepted
- **Date:** 2026-10-12

## Context
"Similar" can mean many things: same tone and look, same plot premise, same director, same popularity tier. Calibration question: for seed *Drive* (2011), the owner picked **Nightcrawler** (shared mood, pacing, visual style; different plot) and **Baby Driver** (shared premise; different tone) as the best suggestions, and did not pick *Only God Forgives* (same director) or *Collateral*.

## Decision
The similarity model weights, in order:
1. **Mood / tone / pacing / visual style** (how the film feels)
2. **Premise / plot / themes** (what the film is about)
3. **Authorship** (director, writer, cinematographer, composer, lead cast): a tie-breaker and diversity signal, not a driver

A good deck for a seed contains films that match on (1), films that match on (2), and ideally films that match on both; it should not be dominated by the seed's director's filmography.

## Consequences
- Per-film features must capture mood and premise separately, so that the two can be weighted and so that the adaptive model can learn which one the user is responding to in this session.
- Plain genre tags and TMDB "similar" lists are insufficient; richer per-film descriptors are required (see the algorithm design ADR when written).
- Deck diversity across the two axes is a goal, not an accident.
