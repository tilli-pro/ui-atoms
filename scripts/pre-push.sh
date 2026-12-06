#!/usr/bin/env bash
# The pre-push hook (lefthook.yml): typecheck and test what this branch changes, not the
# whole repository. It is the same selection the `pr-tests` workflow makes: turbo runs the
# packages changed since the merge-base with origin/main plus their dependents, and vitest
# runs only the tests related to the changed files. CI's `verify` job still runs everything.
#
# With nothing to compare against (origin/main is missing, or the push is main itself) it
# falls back to the full run.
set -euo pipefail
cd "$(dirname "$0")/.."

BASE="$(git merge-base origin/main HEAD 2>/dev/null || true)"
if [ -z "$BASE" ] || [ "$BASE" = "$(git rev-parse HEAD)" ]; then
  echo "pre-push: no base to compare with, running everything"
  pnpm typecheck
  pnpm test
  exit 0
fi

echo "pre-push: checking what changed since $(git rev-parse --short "$BASE")"
pnpm turbo run typecheck --filter="...[$BASE]"
pnpm turbo run test --filter="...[$BASE]" -- --changed="$BASE"
pnpm test:scripts --changed="$BASE"
