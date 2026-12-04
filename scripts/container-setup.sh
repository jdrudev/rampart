#!/usr/bin/env bash
# Shared setup for the container scripts (compose.yaml): refuse to run on the host, copy the
# read-only repo into /app, install dependencies and load the fixture posts. Source it, don't run it.
set -euo pipefail

if [ "${RAMPART_CONTAINER:-}" != "1" ]; then
  echo "This runs only in the container: docker compose run --rm test, or docker compose up preview" >&2
  exit 1
fi

# Work on a copy, so neither the read-only mount nor the host is touched.
rm -rf /app && mkdir -p /app
tar -C /src \
  --exclude=./node_modules --exclude=./dist --exclude=./.astro --exclude=./content \
  --exclude=./test-results --exclude=./.git --exclude=./.claude \
  -cf - . | tar -C /app -xf -
cd /app

npm ci --no-audit --no-fund
npm run content -- tests/fixtures/public
