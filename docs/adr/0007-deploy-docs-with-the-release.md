# ADR-0007: Deploy the docs to production only when main matches npm

- **Status:** Accepted
- **Area:** Tooling
- **Date:** 2026-12-06

## Context

The docs site, its demos and the blocks it shows build on the workspace packages (`workspace:*`), so every merge to `main` put `main` on the site. The packages reach npm only when the Version Packages PR merges, and that PR can wait as long as nobody merges it. In between, the site described an API people couldn't install. The 0.2.0 migration page went live 26 minutes before 0.2.0 was on npm (#32, then #31). For that time, the shadcn/ui and Ant Design blocks used `addressInputOptions()`, which 0.1.4 didn't have. The gap stayed short only because the Version Packages PR was merged right away.

## Decision

Build the production docs only from a `main` with no pending changesets. `apps/docs/vercel.json` sets Vercel's Ignored Build Step to skip a production build while `.changeset/` holds a changeset. Merging the Version Packages PR deletes them, and that build goes out.

## Consequences

- Production shows the latest release on npm, give or take the few minutes the release workflow takes to publish. If a publish fails, the docs are ahead until it's fixed.
- A docs-only merge goes out at once when no release is pending. Anything merged while one is pending, docs, landing page or blog, goes out with that release, so a post can't announce a feature before people can install it.
- A PR documents its own API change, without waiting for the release.
- PR previews build as before: the check only applies when `VERCEL_ENV` is `production`, since a PR's branch carries its changesets. `main` itself has no preview while a release is pending.
- To get a docs fix out while a release is pending, release.
- The check lives in the Vercel project, so `release.yml` needs no Vercel token.

## Alternatives considered

- **Deploy from `release.yml`, after `publish`.** Docs would never go out before npm has the release, but the release workflow would need a Vercel token or deploy hook, and the site would have a second way to deploy besides Vercel's Git integration. Worth doing if a failed publish ever leaves the docs ahead.
- **Versioned docs, or "since 0.2.0" marks.** Upkeep on every page, for a 0.x with one line of releases. Worth another look at 1.0.
- **Release on every merge, without the Version Packages PR.** Docs and npm would move together, but changesets would no longer be batched: 0.2.0 put two breaking changes in one migration.
- **A banner while changesets are pending, or a `next` dist-tag.** The site would still show code that doesn't compile against `latest`, which is what people install.

## References

- `apps/docs/vercel.json`, `apps/docs/scripts/ignore-build.sh`
- `.github/workflows/release.yml`, and "Releasing" in `CONTRIBUTING.md`
- #31 and #32, the 0.2.0 release
