#!/bin/sh
# Builds only the images whose apps changed. An image is known in the registry by the hash of what it
# is made from (the stage `inputs` of the Dockerfile): if that image is already there, it is taken as
# it is, so it keeps its digest and the server does not restart the app for nothing.
#
#   images.sh prepare   decides, builds what is new, fetches the rest; all are then tagged $RELEASE here
#   images.sh publish   pushes the new images and tags every image $RELEASE in the registry
#
# FRESH=1 builds everything (the weekly run, for new base images). The plan between the two commands
# lies in $PLAN. The registry is asked only when logged in; a pull request builds everything.
set -eu

plan=${PLAN:?PLAN must name a file}
: "${RELEASE:?RELEASE must be the commit, compose.yaml tags the images with it}"

config=$(docker compose --profile '*' config --format json)
field() { printf '%s' "$config" | jq --raw-output --arg service "$1" ".services[\$service].$2"; }

# The hash of the pruned app and the Dockerfile, as BuildKit sees them.
inputs_hash() {
  directory=$(mktemp -d)
  docker buildx build --quiet --target inputs --build-arg "APP=$(field "$1" build.args.APP)" \
    --output "type=local,dest=$directory" . > /dev/null
  (cd "$directory" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum) |
    sha256sum | cut -c1-32
  rm -rf "$directory"
}

# True if the registry has it, false if it does not; anything else, say a refused login, stops here.
in_registry() {
  if output=$(docker buildx imagetools inspect "$1" 2>&1); then return 0; fi
  case $output in *"not found"*) return 1 ;; esac
  echo "$output" >&2
  exit 1
}

prepare() {
  : > "$plan"
  set --
  for service in $(docker compose --profile '*' config --services); do
    image=$(field "$service" image)
    hash=$(inputs_hash "$service")
    known="${image%:*}:inputs-$hash"
    if [ "${FRESH:-}" != 1 ] && in_registry "$known"; then
      docker pull --quiet "$known" > /dev/null
      docker tag "$known" "$image"
      echo "$service $known kept" >> "$plan"
      echo "$service: unchanged, $known"
    else
      set -- "$@" "$service"
      echo "$service $known built" >> "$plan"
      echo "$service: to build ($known)"
    fi
  done
  if [ $# -gt 0 ]; then docker compose --profile '*' build --pull "$@"; fi
}

publish() {
  while read -r service known how; do
    image=$(field "$service" image)
    if [ "$how" = built ]; then
      docker tag "$image" "$known"
      docker push --quiet "$image"
      docker push --quiet "$known"
    else
      # Copied inside the registry as it is (not wrapped into a list), so the digest stays the one
      # the server already runs.
      docker buildx imagetools create --prefer-index=false --tag "$image" "$known"
    fi
  done < "$plan"
}

case ${1:-} in
  prepare) prepare ;;
  publish) publish ;;
  *) echo "usage: $0 prepare|publish" >&2; exit 2 ;;
esac
