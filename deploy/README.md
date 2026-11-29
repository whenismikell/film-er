# Deploying film—er to the Hetzner server (ADR-0018)

Current server (2026-10-14): the small Hetzner VPS reached as `company-tool` in `~/.ssh/config` (user `deploy`), shared with the company tool. film—er lives in `~/filmer` there as its own compose project; the company tool's containers, Caddy and firewall rules are never edited.

Prerequisites on the server: Docker with the compose plugin, a reverse proxy that terminates TLS (Caddy, nginx, or Traefik), and a DNS record for the API hostname pointing at the server.

1. `SERVER=user@host deploy/deploy.sh` — syncs `api/` and `deploy/`, builds the image, starts Postgres + API. First run stops to let you set `POSTGRES_PASSWORD` in `deploy/.env` on the server; run it again.
2. `SERVER=user@host POSTGRES_PASSWORD=... deploy/load-remote.sh` — loads the catalogue (films, vectors, availability) through an SSH tunnel. About a minute.
3. **Without a domain (current state):** the API is published on port 8010 over plain HTTP. `ufw` allows 8010, but the **Hetzner Cloud Firewall** (Hetzner Console → Firewalls) must also allow inbound TCP 8010, otherwise the port is filtered from outside. The app carries an ATS exception for this; remove both before any public release.
   **With a domain:** add the reverse-proxy site block (`Caddyfile.snippet` or `nginx.snippet.conf`) for the API hostname → `127.0.0.1:8010`, reload the proxy.
4. `curl https://<api-host>/health` → `{"ok":true,"films":23480}`.
5. Point the app at it: `Settings.defaultAPIBase` in `ios/Filmer/State/Settings.swift`, or the Settings screen in the app.

Memory on the server: Postgres and API are each capped at 1 GB; typical use is far below that.
Nightly availability refresh (ADR-0008) is not wired yet: re-run the pipeline `catalogue` + `load-remote.sh` when needed.

## Web demo (ADR-0026)
`deploy/deploy.sh` also syncs `web/` and builds the `web` service: a static Vite build served by nginx on port 8080. Open `http://<server-ip>:8080/`. The Hetzner Cloud Firewall needs an inbound TCP 8080 rule, like 8010. HTTPS: see "Domain and HTTPS" below.

## Domain and HTTPS
The company tool's Caddy owns 80/443 on this server, and every site on the box rides on it (the house calendar
does the same). film-er's `web` container joins that stack's Docker network so Caddy can reach it by name; the
company tool itself is not modified, only its proxy config gains a site block.
1. Porkbun DNS: `A  film-er  2.28.114.134`.
2. Add the block from `Caddyfile.snippet` to `deploy/Caddyfile` in the company-tool repo (a PR; its CI deploys it),
   then on the server `docker restart company-tool-caddy-1` so the container picks up the new file.
3. `SERVER=company-tool deploy/deploy.sh` here, so `web` is recreated attached to the shared network.
4. https://film-er.michalismikellis.dev serves the landing page, `/app/` the web app and `/legacy/` the first page
   (ADR-0027); `/api/*` is proxied by the web container's nginx to the API, so no second hostname and no CORS.
   Caddy fetches and renews the certificate.
Later: point the iOS app at `https://film-er.michalismikellis.dev/api`, drop `NSAllowsArbitraryLoads`, and close
ports 8010/8080 in the Hetzner firewall.
