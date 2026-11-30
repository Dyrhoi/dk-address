#!/usr/bin/env bun
/**
 * Pack and publish the @dk-address packages. The release workflow runs this; you only run it
 * yourself for the one-off first publish (see "Releasing" in CONTRIBUTING.md).
 *
 * Changesets 3 publishes a Bun workspace with plain `npm publish`, which would leave `workspace:*`
 * and `catalog:` in the published package.json. So we pack with `bun pm pack`, which resolves both,
 * and publish the tarballs with npm, which does trusted publishing and provenance.
 *
 *   bun scripts/release.ts pack [dir]        pack every package version that isn't on npm yet
 *   bun scripts/release.ts publish [dir]     publish the tarballs in dir, then tag them
 *
 * Flags:
 *   --no-tag    skip `changeset git-tag` after publishing (for the first publish, which isn't a release)
 *
 * `dir` defaults to `.release`. Build first: `bun run build --filter="@dk-address/*"`.
 *
 * Fields under `publishConfig` that npm doesn't read itself (`exports`, `main`, `types`, ...) replace
 * the top-level ones in the packed package.json, the way pnpm does it. In the repo, `exports` points
 * at `src` so the workspace runs on source; the published package points at `dist`.
 */

import { $, Glob } from "bun";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const MANIFEST = "release.json";

/**
 * Where we run npm. Inside the repo, npm reads the root `devEngines`, which asks for Bun, and warns
 * on every command. Our npm calls take absolute paths, so they don't need the repo as cwd.
 */
const NPM_CWD = os.tmpdir();

/** `publishConfig` fields that replace the top-level field of the same name when packing. */
const OVERRIDABLE = [
  "exports",
  "main",
  "module",
  "types",
  "typings",
  "bin",
  "browser",
  "typesVersions",
];

type PlanEntry = { kind: string; name: string; version: string; access: string; tag: string };
type Release = { name: string; version: string; access: string; tag: string; tarball: string };
type PackageJson = Record<string, unknown> & {
  name: string;
  version: string;
  publishConfig?: Record<string, unknown>;
};

async function findWorkspaces(): Promise<Map<string, string>> {
  const root = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
  const dirs = new Map<string, string>();
  for (const pattern of root.workspaces.packages as string[]) {
    for await (const file of new Glob(`${pattern}/package.json`).scan({ cwd: ROOT })) {
      const dir = path.join(ROOT, path.dirname(file));
      const pkg = JSON.parse(await readFile(path.join(dir, "package.json"), "utf8"));
      dirs.set(pkg.name, dir);
    }
  }
  return dirs;
}

/** Every relative file path (`./dist/index.js`) in a manifest field, however deeply nested. */
function filePaths(value: unknown): string[] {
  if (typeof value === "string") return value.startsWith("./") ? [value] : [];
  if (value && typeof value === "object") return Object.values(value).flatMap(filePaths);
  return [];
}

/** Write the package.json that gets packed, and return the original text to restore. */
async function applyPublishConfig(dir: string): Promise<string> {
  const file = path.join(dir, "package.json");
  const original = await readFile(file, "utf8");
  const pkg = JSON.parse(original) as PackageJson;
  const publishConfig = { ...pkg.publishConfig };

  for (const field of OVERRIDABLE) {
    if (!(field in publishConfig)) continue;
    for (const target of filePaths(publishConfig[field])) {
      if (!(await Bun.file(path.join(dir, target)).exists())) {
        throw new Error(
          `${pkg.name}: ${target} doesn't exist. Run \`bun run build --filter="@dk-address/*"\` first.`,
        );
      }
    }
    pkg[field] = publishConfig[field];
    delete publishConfig[field];
  }

  pkg.publishConfig = publishConfig;
  await writeFile(file, `${JSON.stringify(pkg, null, 2)}\n`);
  return original;
}

async function isPublished(name: string, version: string): Promise<boolean> {
  const result = await $`npm view ${`${name}@${version}`} version`.cwd(NPM_CWD).nothrow().quiet();
  return result.exitCode === 0 && result.stdout.toString().trim() === version;
}

/**
 * npm gets this process's terminal, so when you publish from your machine it can ask for 2FA. Bun
 * Shell (`$`) doesn't pass stdin through, so npm couldn't prompt there.
 */
async function npmPublish(release: Release, dir: string) {
  const tarball = path.join(dir, release.tarball);
  const args = ["publish", tarball, "--access", release.access, "--tag", release.tag];
  const npm = Bun.spawn(["npm", ...args], {
    cwd: NPM_CWD,
    stdio: ["inherit", "inherit", "inherit"],
  });
  const code = await npm.exited;
  if (code !== 0) throw new Error(`npm publish ${release.tarball} exited with code ${code}.`);
}

async function pack(dir: string) {
  await mkdir(dir, { recursive: true });
  const planFile = path.join(dir, "publish-plan.json");
  await $`bun x changeset publish-plan --output ${planFile}`.cwd(ROOT);
  const plan = JSON.parse(await readFile(planFile, "utf8")) as { plan: PlanEntry[][] };

  const workspaces = await findWorkspaces();
  const releases: Release[] = [];

  for (const entry of plan.plan.flat()) {
    if (entry.kind !== "publish") continue;
    const workspace = workspaces.get(entry.name);
    if (!workspace) throw new Error(`${entry.name} isn't a workspace package.`);

    const original = await applyPublishConfig(workspace);
    try {
      const tarball = (
        await $`bun pm pack --destination ${dir} --quiet`.cwd(workspace).text()
      ).trim();
      releases.push({ ...entry, tarball: path.basename(tarball) });
      console.log(`Packed ${entry.name}@${entry.version}`);
    } finally {
      await writeFile(path.join(workspace, "package.json"), original);
    }
  }

  await writeFile(path.join(dir, MANIFEST), `${JSON.stringify({ releases }, null, 2)}\n`);
  if (releases.length === 0) console.log("Nothing to publish: every version is on npm already.");
}

async function publish(dir: string, { tag }: { tag: boolean }) {
  const { releases } = JSON.parse(await readFile(path.join(dir, MANIFEST), "utf8")) as {
    releases: Release[];
  };

  for (const release of releases) {
    const id = `${release.name}@${release.version}`;
    if (await isPublished(release.name, release.version)) {
      console.log(`Skipped ${id}: it's on npm already.`);
      continue;
    }
    await npmPublish(release, dir);
    console.log(`Published ${id}`);
  }

  // Tags every package version that has no tag yet. Run by the release workflow, this also writes
  // the tags to CHANGESETS_OUTPUT, which changesets/action reads to push them and create releases.
  if (tag) await $`bun x changeset git-tag`.cwd(ROOT);
}

const args = process.argv.slice(2);
const [command, dirArg] = args.filter((arg) => !arg.startsWith("--"));
const dir = path.resolve(dirArg ?? path.join(ROOT, ".release"));

if (command === "pack") {
  await pack(dir);
} else if (command === "publish") {
  await publish(dir, { tag: !args.includes("--no-tag") });
} else {
  console.error("Usage: bun scripts/release.ts pack|publish [dir] [--no-tag]");
  process.exit(1);
}
