# film—er Glossary

Ubiquitous language for the project. One term, one meaning. Terms marked **(open)** are not yet pinned down by a decision.

| Term | Meaning | Status |
|---|---|---|
| **Seed film** | The film the user picks as the starting point. Every suggestion in a session is "something like this". | settled |
| **Session** | One complete run: pick seed → round → showdown → pick → (feedback). Self-contained; nothing carries over (ADR-0005). | settled |
| **Round** | The swiping phase of a session. Runs until the shortlist reaches the **shortlist target** (ADR-0007). Not a fixed number of cards. | settled |
| **Shortlist target** | How many *would watch* verdicts a round collects before it ends. User setting: 15, 30, 50 or 100. (Formerly called "deck size".) | settled |
| **Candidate pool** | The ranked set of films the round draws from, re-scored after each verdict (ADR-0003). Effectively unbounded; refilled by the backend. | settled |
| **Candidate** | A film shown as a card in a round. | settled |
| **Card** | The on-screen representation of a candidate: poster-first front, tap-to-flip back with synopsis and credits (ADR-0023). | settled |
| **Queue** | The handful of pre-ranked cards the app holds locally so swiping never waits on the network (ADR-0025). | settled |
| **Verdict** | The user's response to a candidate. Swipe left = **reject**, swipe right = **would watch**. Applies within the round only. Left swipes are free and do not count toward the target. | settled |
| **Reject** | Left swipe. Means "not tonight" for any reason, including "already seen". Weak negative signal to the adaptive model. | settled |
| **Would watch** | Right swipe. Adds the film to the shortlist. Strong positive signal to the adaptive model. | settled |
| **Shortlist** | All candidates that received a *would watch* verdict in the round. Size equals the shortlist target when the round ends normally. | settled |
| **Early finish** | Ending a round before the target is reached and going to the showdown with the shortlist so far. Always available from 2 shortlisted films; nudged after a reject streak (ADR-0011). | settled |
| **Reject streak** | Count of consecutive left swipes. Resets on a right swipe. Triggers the early-finish nudge. | settled |
| **Duel** | Two shortlist films shown side by side: "would you rather watch this or that?" | settled |
| **Showdown** | Winner-stays sequence of duels that reduces the shortlist to one (ADR-0006). | settled |
| **Champion** | The current winner in a showdown, facing the next challenger. | settled |
| **Pick** | The single film left standing after the showdown: tonight's film. | settled |
| **Availability** | Where a film can be watched on demand in the user's region. Shown on cards; films with none are excluded from the pool (ADR-0008). | settled |
| **Region** | The country whose availability data applies to the session. Device region by default, overridable in settings (ADR-0012). | settled |
| **Quality floor** | Server-side minimum on vote count / rating / popularity that a film must clear to enter any candidate pool (ADR-0014). | settled |
| **Similarity** | Blend of mood/aesthetic match and premise match, with authorship as tie-breaker (ADR-0009), computed by the taste state (ADR-0016). | settled |
| **Film vector** | A film's features: a **premise block** (text embedding of TMDB overview/keywords), a **mood block** (Tag Genome scores, inferred where missing) and sparse authorship facets (ADR-0019). | settled |
| **Tag Genome** | MovieLens dataset of ~1,100 tag relevance scores per film (e.g. *atmospheric*, *slow*, *neo-noir*). Source of the mood block (ADR-0019). | settled |
| **Tag inference** | Predicting a film's Tag Genome scores from its nearest neighbours in premise-embedding space when the real scores are missing (ADR-0019). | settled |
| **Taste state** | What the session currently believes the user wants: centroid of liked films, per-dimension agreement weights, and a weak repulsion from rejects. Recomputed after every right swipe (ADR-0016). | settled |
| **Agreement weights** | Per-dimension weights that are high where the liked films agree and low where they differ: the formal version of "what do they have in common". | settled |
| **Facet** | A human-readable feature (e.g. "slow-burn", "neon nights", "heist"). Kept in telemetry only; never shown to the user (ADR-0021). | settled |
| **Portfolio demo** | The app shown inside an iPhone frame on the owner's website; the first public surface (ADR-0022). Format deferred to publishing time. | deferred |
| **Session feedback** | Optional 1-5 star rating plus free text on suggestion quality, sent with the anonymised session trace (ADR-0010). | settled |
