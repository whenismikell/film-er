#!/usr/bin/env bash
# Load the pipeline output into the server's Postgres through an SSH tunnel (DB is loopback-only on the server).
# Usage: SERVER=user@host POSTGRES_PASSWORD=... deploy/load-remote.sh
set -euo pipefail
SERVER="${SERVER:?user@host}"
PW="${POSTGRES_PASSWORD:?}"
cd "$(dirname "$0")/../pipeline"
ssh -f -N -L 55433:127.0.0.1:5433 "$SERVER"
trap 'pkill -f "ssh -f -N -L 55433:127.0.0.1:5433" || true' EXIT
uv run filmer-pipeline load --dsn "postgresql://filmer:${PW}@127.0.0.1:55433/filmer"
