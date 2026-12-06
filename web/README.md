# film-er web

Everything served at [film-er.michalismikellis.dev](https://film-er.michalismikellis.dev) from one nginx
container ([ADR-0026](../docs/adr/0026-web-demo.md), [ADR-0027](../docs/adr/0027-landing-at-root.md)):

| Address | What | Source |
|---|---|---|
| `/` | The landing page | [`site/`](site/): static HTML, CSS and JavaScript |
| `/app/` | The web app: a replica of the iPhone app on the same API, in an iPhone frame on wide screens and full screen on a phone | [`src/`](src/): React 19, TypeScript, Vite, Motion |
| `/legacy/` | The first landing page, kept as it shipped | the same React build, which reads its path |
| `/api/` | The backend, proxied to the API container | [`../api`](../api/) |

```bash
npm ci
npm run dev        # the app alone, with hot reload: http://localhost:5173/app/
npm run build      # type-check, then the whole site into dist/
npm run preview    # serve dist/ as deployed: http://localhost:4173
```

`dev` and `preview` proxy `/api` to the live site, so the catalogue search and sessions work without a local
backend; `FILMER_API=http://localhost:8000 npm run dev` uses a local API instead.

## Layout

```
web/
├── site/                  the landing page (served at /)
│   ├── index.html         markup and copy
│   ├── landing.css        the page's own styles, over the design kit
│   ├── landing.js         the hero's swipe loop, the four interactive steps, the poster flips, the counters
│   ├── src/counter.ts     the counting numbers (Motion), bundled into dist/counter.js
│   ├── assets/            a vendored design kit (layout, motion, diagrams), used unmodified
│   └── img/               logo lettering, icons, the iPhone bezel
├── src/                   the React app (served at /app/ and /legacy/)
│   ├── screens/           seed search, swipe deck, showdown, pick
│   ├── components/        cards, flip, confetti, provider pills, the phone frame
│   └── lib/               API client and session state
├── public/                the app's icons and logo
├── scripts/assemble.mjs   lays the built site round the app in dist/
├── nginx.conf             routes /, /app/, /legacy/ and /api/
└── Dockerfile             build stage + nginx
```

## Build output

`npm run build` runs `tsc`, builds the app into `dist/app/` with base `/app/`, copies `site/` to the root of
`dist/`, places the legacy entry at `dist/legacy/index.html`, and bundles the counter into `dist/counter.js`.
The app's files are content-hashed and cached for a year; the site's files keep fixed names and revalidate.

## Notes

- Posters are loaded from TMDB's image service at runtime and never stored here.
- The landing page is held on its dark base until its first screen is complete (fonts, logo, hero posters, the
  hero's shader frame), then shown at once; the hero's entrance starts at that moment. It never waits more than
  3 s once the tab is in view, and without script nothing is held (the head script in `site/index.html`).
- The landing page keeps its motion off the main thread, so it stays smooth while the page is busy:
  - The hero's swipe keyframes animate only `transform` and `opacity`. A `z-index` or a `steps()` timing in
    them makes Chrome or Safari run the whole animation on the main thread, so the cards' order is a
    separate animation.
  - The hero's still shader frame is drawn only when it is shown or resized.
  - The ranking section's dots slide as a layer instead of being repainted.
  - Text that changes often (the swipe's labels, the counting numbers) changes inside its text node.
    Replacing the node makes the kit's `:has()` rules restyle the whole page.
- The landing page respects `prefers-reduced-motion`: the loops hold a still frame and the numbers stand as written.
- The demo dialog on wide screens embeds the app at `/app/?embed=1`; on a phone, "Try the demo" opens
  `/app/?demo=landing` full screen, and its Done button returns to the landing.
- The dialog needs the proxy to allow same-origin frames (`X-Frame-Options SAMEORIGIN`, see
  [`deploy/Caddyfile.snippet`](../deploy/Caddyfile.snippet)). The page asks first; where frames are refused,
  "Try the demo" opens the app on its own page instead.
