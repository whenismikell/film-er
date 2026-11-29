# Deploying film—er to the Hetzner server (ADR-0018)

Current server (2026-10-14): the small Hetzner VPS reached as `company-tool` in `~/.ssh/config` (user `deploy`), shared with the company tool. film—er lives in `~/filmer` there as its own compose project; the company tool's containers, Caddy and firewall rules are never edited.

Prerequisites on the server: Docker with the compose plugin, and the company tool's Caddy (it terminates TLS for
every site on the box; see "Domain and HTTPS" below).

1. `SERVER=user@host deploy/deploy.sh` — syncs `api/`, `web/` and `deploy/`, builds the images, starts Postgres,
   the API and the web container. First run stops to let you set `POSTGRES_PASSWORD` in `deploy/.env` on the
   server; run it again.
2. `SERVER=user@host POSTGRES_PASSWORD=... deploy/load-remote.sh` — loads the catalogue (films, vectors,
   availability) through an SSH tunnel to Postgres on the server's loopback. About a minute.
3. `curl https://film-er.michalismikellis.dev/api/health` → `{"ok":true,"films":23480}`.

No container port is published to the internet: Caddy reaches the web container over Docker's network, the web
container's nginx proxies `/api/` to the API, and Postgres listens on the server's loopback only. Both the
website and the iPhone app use `https://film-er.michalismikellis.dev/api`.

Memory on the server: Postgres and API are each capped at 1 GB; typical use is far below that.
Nightly availability refresh (ADR-0008) is not wired yet: re-run the pipeline `catalogue` + `load-remote.sh` when needed.

## Web (ADR-0026, ADR-0027)
The `web` service is a static build served by nginx: the landing page at `/`, the web app at `/app/`, the first
landing page at `/legacy/`, and `/api/` proxied to the API (`web/nginx.conf`).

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
Since 2026-11-29 the iOS app uses `https://film-er.michalismikellis.dev/api` with no App Transport Security
exception, and the plain-HTTP ports 8010 (API) and 8080 (web) are no longer published.
