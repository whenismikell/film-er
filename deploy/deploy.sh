#!/usr/bin/env bash
# Sync api/, web/ and deploy/ to the server and (re)build + restart the stack.
# Usage: SERVER=user@host [REMOTE_DIR=~/filmer] deploy/deploy.sh
set -euo pipefail
SERVER="${SERVER:?user@host}"
REMOTE_DIR="${REMOTE_DIR:-filmer}"
cd "$(dirname "$0")/.."
rsync -az --delete --exclude .venv --exclude __pycache__ --exclude .env --exclude .pytest_cache api/ "$SERVER:$REMOTE_DIR/api/"
rsync -az --delete --exclude node_modules --exclude dist --exclude .playwright-mcp --exclude shots --exclude .taste-skill --exclude "*.tsbuildinfo" web/ "$SERVER:$REMOTE_DIR/web/"
rsync -az --exclude .env deploy/ "$SERVER:$REMOTE_DIR/deploy/"
ssh "$SERVER" "cd $REMOTE_DIR/deploy && test -f .env || (cp .env.example .env && echo 'EDIT deploy/.env on the server: set POSTGRES_PASSWORD' && exit 1)"
ssh "$SERVER" "cd $REMOTE_DIR/deploy && docker compose up -d --build && docker compose ps"
