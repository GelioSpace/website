#!/bin/sh
# Takes the live release from GitHub and starts it. Does nothing when it already runs.
# Lies on the server next to compose.yaml; a timer starts it, see README.md.
set -eu
cd "$(dirname "$0")"

docker compose pull --quiet
docker compose up --detach --no-build --wait --wait-timeout 120
docker image prune --force --filter label=org.opencontainers.image.vendor=Geliospace
