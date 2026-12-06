#!/usr/bin/env bash
set -euo pipefail

# Pass the same -p, --env-file, and -f options used when starting the stack.
compose() { docker compose "${compose_args[@]}" "$@"; }
compose_args=("$@")
work=$(mktemp -d)
resume=()

cleanup() {
  local status=$?
  if (( ${#resume[@]} )); then
    compose start "${resume[@]}" >&2 || status=1
  fi
  rm -f -- "$work/pg.dump" "$work/volumes.tar"
  rmdir -- "$work"
  exit "$status"
}
trap cleanup EXIT

# A maintenance window gives the database, upload files, and durable queue the
# same application-level cutoff. Finish active handlers before archiving.
running=$(compose ps --services --status running api worker redis postgres)
for service in api worker redis postgres; do
  if ! grep -qx "$service" <<<"$running"; then
    printf '%s must be running before a consistent snapshot\n' "$service" >&2
    exit 1
  fi
done
resume=(api worker)
compose stop api worker >&2
compose exec -T postgres pg_dump -U playground -d playground -Fc --no-owner --no-privileges > "$work/pg.dump"
resume=(redis api worker)
compose stop redis >&2
compose run --rm -T --no-deps volume-tools -C /backup -cf - files redis > "$work/volumes.tar"
tar -C "$work" -cf - pg.dump volumes.tar
