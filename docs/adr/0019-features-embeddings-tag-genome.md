# ADR-0019: Film vectors come from open-source text embeddings fused with MovieLens Tag Genome, with tag inference for uncovered films

- **Status:** accepted
- **Date:** 2026-10-12

## Context
ADR-0016 needs a mood block and a premise block per film. ADR-0017 forbids paid model calls. The owner wants the pipeline to take minutes to an hour on their Mac, not days, which rules out per-film LLM profiling for v1.

## Decision
Build the film vector from free inputs only:

1. **Premise block**: an open-source sentence-embedding model (run locally) over a composed text per film: TMDB overview + TMDB keywords + genres + tagline + decade. Captures what the film is about.
2. **Mood block**: MovieLens **Tag Genome** relevance scores (~1,100 tags such as *atmospheric*, *neo-noir*, *slow*, *stylized*, *dark*, *feel-good*, *visually appealing*) for the films it covers. MovieLens `links.csv` maps MovieLens ids to TMDB ids.
3. **Tag inference** for films outside Tag Genome coverage: predict their genome scores by k-nearest-neighbour regression in premise-embedding space (average the genome vectors of the k most similar covered films, k≈20). Mark inferred vectors with a confidence flag so scoring can discount them slightly.
4. **Authorship facets**: sparse one-hot features for director, writers, composer, cinematographer and top-3 cast from TMDB credits.

Dimensionality: embedding at the model's native size (e.g. 384 or 768), genome reduced by PCA to ~128 dimensions for scoring while keeping the full tag vector for facet lookup.

## Consequences
- Zero money; minutes to an hour of compute on an Apple Silicon Mac.
- Tag Genome is distributed under a research/non-commercial licence; compatible with ADR-0013, must be replaced or re-licensed before monetisation.
- Mood quality is strongest for the ~10-14k films Tag Genome covers and degrades gracefully (inferred) elsewhere.
- Pipeline is deterministic and re-runnable; re-run when TMDB data or the catalogue changes.
- An LLM-profile upgrade path (ADR-0016 feature quality) remains open for later and would slot in as a third block.
