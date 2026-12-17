// Deploy build step (wrangler.jsonc, build.command): copies the stage 2 site,
// before/index.html, into dist/_before/ so the Worker can serve it at
// before.kestrel-labs.co.uk. Fails if the file is not byte for byte the one
// recorded in notes/build-log.md, so a changed "before" site is never deployed.
//
//   node scripts/add-before.mjs      (after astro build)

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ROOT, DIST } from "../tests/pages.mjs";

const SHA256 = "8bfb6441f85a1588278a4ea0ee4ad39ff9a5cd97781d23b275071efe1ddabee6";

const source = path.join(ROOT, "before", "index.html");
const bytes = await readFile(source);
const hash = createHash("sha256").update(bytes).digest("hex");
if (hash !== SHA256) {
  console.error(`before/index.html has changed: SHA-256 ${hash}, expected ${SHA256}. Not deploying it.`);
  process.exit(1);
}

const target = path.join(DIST, "_before", "index.html");
await mkdir(path.dirname(target), { recursive: true });
await writeFile(target, bytes);
console.log(`Copied before/index.html (${bytes.length} bytes, SHA-256 ${hash.slice(0, 12)}…) to dist/_before/`);
