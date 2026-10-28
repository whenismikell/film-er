# ADR-0026: A web replica of the app for the portfolio, hosted on the Hetzner server

- **Status:** accepted
- **Date:** 2026-10-28
- **Resolves:** the demo-format question left open in ADR-0022

## Context
The native app cannot run in a browser, and streaming a simulator costs money (ADR-0017). The owner wants the full app, as close to identical as possible, viewable on their portfolio site inside an iPhone frame.

## Decision
Build a web client of the same backend (ADR-0004, ADR-0018) that replicates every screen and interaction of the iOS app: React + TypeScript + Vite, the Motion library for animation, plain CSS with the same design tokens. On desktop it renders inside a CSS iPhone frame; on a phone browser it fills the viewport. It is served by an nginx container next to the API on the Hetzner server.

## Consequences
- One backend, two clients. Behaviour (scoring, showdown, feedback) stays identical because it lives server-side.
- The API needs CORS for the web origin.
- Served on plain HTTP by IP (port 8080) until a domain exists; port 8080 is one Cloudflare can proxy, so HTTPS can later come from a free Cloudflare front without touching the company tool's Caddy.
- The iOS app remains the primary product; the web replica is a demo and must not drift ahead of it.
- 2026-10-28: on wide screens the frame sits beside a landing panel (logo artwork, four-step explanation, inert App Store / Google Play pills with a "Not available" tooltip, "Coming soon"). The frame follows iPhone 16 point geometry: 393×852 screen with 55pt corners inside a 433×892 body, 59/34pt safe areas, island 125×37 at 11pt, clock and indicators centred in the two "ears". A photographic bezel (Apple Design Resources "Product Bezels") can replace the CSS body later without touching the screen layer.
