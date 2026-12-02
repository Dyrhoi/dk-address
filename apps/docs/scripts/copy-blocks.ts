// Copy each block's built demo (blocks/<name>/dist) into public/blocks/<name>/ so the
// production docs can iframe it. turbo builds the blocks first (see apps/docs/turbo.json).
import { cpSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const blocks = ["antd", "shadcn", "html"];

for (const name of blocks) {
  const from = fileURLToPath(new URL(`../../../blocks/${name}/dist/`, import.meta.url));
  const to = fileURLToPath(new URL(`../public/blocks/${name}/`, import.meta.url));
  if (!existsSync(from)) {
    throw new Error(
      `blocks/${name}/dist is missing. Build it first: bun run build (from the repo root).`,
    );
  }
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  console.log(`copied blocks/${name}/dist -> apps/docs/public/blocks/${name}/`);
}
