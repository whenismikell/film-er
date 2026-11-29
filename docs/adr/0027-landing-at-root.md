# ADR-0027: A static landing page at the site root; the web app moves to /app/, the first page to /legacy/

- **Status:** accepted
- **Date:** 2026-11-29
- **Amends:** ADR-0026

## Context
Until now the web app was the whole site: on wide screens the phone frame sat beside a short pitch, and on a
phone the pitch came first with the app behind a "Demo app" button. A portfolio visitor should first learn what
film-er is and how it ranks films, then try it. The original page is worth keeping as a record of where the
project started.

## Decision
- `/` serves a static landing page (`web/site`): what the app does, how a swipe re-ranks the catalogue, the four
  steps as small working demos, and the catalogue's numbers. No framework; it loads the app only when asked.
- `/app/` serves the React app on its own (Vite base `/app/`). The landing opens it in an iPhone-framed dialog on
  wide screens (`?embed`) and full screen on a phone (`?demo=landing`, Done returns to the landing).
- `/legacy/` serves the same React build; the app reads its path and shows the original pitch there, unchanged.
- `/landing/`, where the new page was first reviewed, redirects to `/`.

## Consequences
- One nginx container still serves everything, with no new service or cost (ADR-0017).
- The app's hashed files are cached for a year; the landing's unhashed files revalidate on every visit.
- The landing hot-links TMDB posters as the app does; nothing from TMDB is stored in the repository.
- The legacy page receives no further changes: it is a record, not a product.
