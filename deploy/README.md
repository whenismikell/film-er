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
`deploy/deploy.sh` also syncs `web/` and builds the `web` service: a static Vite build served by nginx on port 8080. Open `http://<server-ip>:8080/`. The Hetzner Cloud Firewall needs an inbound TCP 8080 rule, like 8010. For HTTPS without touching the company tool's Caddy: put a domain on Cloudflare (free), proxied, origin port 8080.

## Domain and HTTPS (Cloudflare, free)
The company tool's Caddy owns 80/443 on this server, so film-er's TLS terminates at Cloudflare instead:
1. Cloudflare → Add site `michalismikellis.dev` (Free plan). It imports the existing DNS records; check them.
2. Porkbun → Domain → Nameservers: replace with the two Cloudflare nameservers shown. Wait for "Active".
3. Cloudflare DNS: `A  film-er  2.28.114.134`, proxy ON (orange cloud).
4. Rules → Origin Rules → create: *if* Hostname equals `film-er.michalismikellis.dev` *then* Destination port = 8080.
5. SSL/TLS → Overview: mode **Flexible** (origin is plain HTTP on 8080). Edge Certificates: **Always Use HTTPS** on.
6. Done: https://film-er.michalismikellis.dev serves the page, and `/api/*` is proxied by the web container's nginx to the API, so no second hostname and no CORS.
Later hardening: Cloudflare Origin CA certificate in nginx on 8443 with mode Full (strict); restrict the Hetzner 8080 rule to Cloudflare's IP ranges; point the iOS app at `https://film-er.michalismikellis.dev/api` and drop `NSAllowsArbitraryLoads`.
