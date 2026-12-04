#!/usr/bin/env bash
# Full local check, run inside the test container (compose.yaml): unit tests, type check,
# build from the fixture posts, then Playwright against the built site.
set -euo pipefail
source "$(dirname "$0")/container-setup.sh"

npm test
npm run check
# Build as the deploy does first, and fail if the private design page would ship.
RAMPART_DESIGN= npm run build
if [ -e dist/design ]; then echo "dist/design exists in a deploy build: /design/ must stay private" >&2; exit 1; fi
npm run build

rm -rf /out/report /out/artifacts /out/screens
npx playwright test
