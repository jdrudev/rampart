#!/usr/bin/env bash
# Full local check, run inside the test container (compose.yaml): unit tests, type check,
# build from the fixture posts, then Playwright against the built site.
set -euo pipefail

if [ "${RAMPART_CONTAINER:-}" != "1" ]; then
  echo "Tests run only in the container: docker compose run --rm test" >&2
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
npm test
npm run content -- tests/fixtures/public
npm run check
# Build as the deploy does first, and fail if the private design page would ship.
RAMPART_DESIGN= npm run build
if [ -e dist/design ]; then echo "dist/design exists in a deploy build: /design/ must stay private" >&2; exit 1; fi
npm run build

rm -rf /out/report /out/artifacts /out/screens
npx playwright test
