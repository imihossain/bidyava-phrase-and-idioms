#!/bin/sh
# Runs pnpm with a workspace-wide mutex, so parallel agents never write the lockfile at the same time.
#   scripts/pnpm-locked.sh --filter @phrase/web add zod
LOCK="$(cd "$(dirname "$0")/.." && pwd)/.pnpm-mutex"
n=0
until mkdir "$LOCK" 2>/dev/null; do
  n=$((n+1)); [ $n -gt 600 ] && { echo "pnpm mutex busy for 10 min; remove $LOCK if stale" >&2; exit 1; }
  sleep 1
done
trap 'rmdir "$LOCK"' EXIT INT TERM
cd "$(dirname "$0")/.." && pnpm "$@"
