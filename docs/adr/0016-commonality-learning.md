# ADR-0016: The adaptive model learns what the right-swiped films have in common, recomputed fresh after every right swipe

- **Status:** accepted (behaviour); the formulas below are the proposed first implementation
- **Date:** 2026-10-12

## Context
ADR-0003 says the deck adapts within a round. The owner's requirement, in their words: every right swipe must teach the algorithm something; it must find what the liked films have in common (themes, plot, characters, mood, anything) and fuse that with what it already knows, recalculating afresh so the next suggestion is the best prediction yet. Left swipes are weak evidence because they also mean "already seen" (ADR-0007).

## Decision
The session keeps a **taste state** derived only from the seed and the verdicts so far. It is recomputed from scratch after every right swipe (and cheaply nudged after left swipes). Candidates are scored against it and the top-scoring unseen candidate is the next card, subject to diversity and exploration rules.

### Film representation
Every film has a feature vector made of two blocks, matching ADR-0009:
- **Mood block**: tone, pacing, intensity, humour, darkness, visual style, era-feel, "atmospheric", etc.
- **Premise block**: themes, plot devices, setting, character archetypes, relationships, genre.
- Plus **authorship facets** (director, writer, composer, cinematographer, lead cast) as sparse features, low weight.
Where features come from is decided in the feature-source ADR.

### Taste state (recomputed per right swipe)
Let `L` = {seed} ∪ {right-swiped films}, `R` = {left-swiped films}.
1. **Centroid** `c` = mean of vectors in `L` (seed weighted ×2 while |L| ≤ 3, then ×1).
2. **Agreement weights** `w_d` per feature dimension `d`: dimensions where the films in `L` *agree* (low variance, far from the catalogue mean) get high weight; dimensions where they disagree get low weight. This is the "what do they have in common" step. With |L| = 1 all weights are uniform.
3. **Repulsion** `r` = mean of vectors in `R`, used with a small coefficient (e.g. 0.2) because rejects are ambiguous.

### Scoring a candidate `x`
`score(x) = Σ_d w_d · sim_d(x, c)  −  λ_r · sim(x, r)  +  λ_pop · popularity_prior(x)  +  ε_explore`
- `sim_d` is per-dimension similarity (cosine within each block, blocks weighted mood > premise > authorship per ADR-0009).
- `popularity_prior` is a mild nudge toward better-known films early in the round that decays as |L| grows.
- `ε_explore` is a small random term (Thompson-style) so identical sessions are not identical and the model can discover a dimension the user responds to.

### Deck diversity
Do not show two near-duplicates in a row. A candidate is penalised if it is too similar to the last 3 shown cards (maximal marginal relevance). This matters more under ADR-0007 where sessions can be long.

### Candidate pool and refill
Candidates are drawn from the quality-floored, region-available catalogue (ADR-0008, ADR-0014). The scorer ranks the whole pool each time (tens of thousands of dot products: trivial on a phone or a server). No fixed deck.

### Explainability
Because `w_d` is explicit, the app can show *why*: the top agreed-upon facets ("slow-burn · neon nights · lone protagonist"). Whether to surface this is a UX decision.

## Consequences
- Fully deterministic given a random seed; testable offline against logged sessions (ADR-0010).
- The quality ceiling is set by the film vectors, not the learner. Feature quality is where effort must go.
- Recomputing from scratch is cheap because |L| ≤ 100 and vectors are small.
- The same machinery works wherever scoring runs (device or server).
