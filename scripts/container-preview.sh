#!/usr/bin/env bash
# Serve the built site, private /design/ page included, from the preview container (compose.yaml).
# compose publishes it on 127.0.0.1:4321 only, so it's reachable from this PC and nowhere else.
set -euo pipefail
source "$(dirname "$0")/container-setup.sh"

npm run build
echo
echo "  Rampart preview: http://localhost:4321/   design page: http://localhost:4321/design/"
echo "  Ctrl+C to stop."
echo
exec npm run preview -- --host 0.0.0.0 --port 4321
