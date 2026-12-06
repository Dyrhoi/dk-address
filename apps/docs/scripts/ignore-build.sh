#!/bin/sh
# Vercel's Ignored Build Step (`ignoreCommand` in ../vercel.json). Vercel runs it from apps/docs
# before each build: exit 0 skips the build, exit 1 runs it.
#
# Production shows what's on npm (ADR-0007), so it isn't built while main has changesets that the
# Version Packages PR hasn't released yet. Merging that PR deletes them, and its build deploys.
# Previews always build: a PR's branch carries its own changesets.

[ "$VERCEL_ENV" = production ] || exit 1

for file in ../../.changeset/*.md; do
  # A glob that matches nothing stays as written, and Changesets ignores README.md.
  [ -f "$file" ] && [ "$(basename "$file")" != README.md ] || continue
  echo "Skipping the production build: main has changesets that aren't on npm yet."
  echo "The docs go to production when the Version Packages PR merges (ADR-0007)."
  exit 0
done

exit 1
