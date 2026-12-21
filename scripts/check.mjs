// npm run check: SPEC.md checks 1 to 5 on every page that exists. Exits non-zero
// if any fails. Check 6 is the owner's sign-off and is not automated.
//
//   1. Clean build: astro build exits 0, and no page logs a console error
//      (tests/clean-load.spec.mjs, at the three check viewports).
//   2. Design tokens: scripts/check-tokens.mjs.
//   3. Scores: scripts/lighthouse.mjs, median of three cold runs per page.
//   4. Reduced motion: tests/reduced-motion.spec.mjs.
//   5. Screen sizes: tests/screen-sizes.spec.mjs.
//
// Before them, the private-details guard (stage 7): scripts/check-private.mjs fails
// on any key, email address, phone number or Windows home path in a file in git.
//
// Every check runs even if an earlier one fails, except that nothing can run
// without a build. Evidence (screenshots, Lighthouse reports) goes to check-results/.
//
//   npm run check
//   npm run check -- --runs 1      fewer Lighthouse runs, for a quick loop

import { spawn } from "node:child_process";
import { rm, mkdir } from "node:fs/promises";
import path from "node:path";
import { preview } from "astro";
import { checkTokens } from "./check-tokens.mjs";
import { checkPrivate } from "./check-private.mjs";
import { runLighthouse, THRESHOLDS } from "./lighthouse.mjs";
import { ROOT, RESULTS, builtPages } from "../tests/pages.mjs";

const args = process.argv.slice(2);
const runsAt = args.indexOf("--runs");
const runs = runsAt >= 0 ? Number(args[runsAt + 1]) : 3;
const PORT = 4329;
const BASE = `http://127.0.0.1:${PORT}/`;

const results = [];
const record = (n, name, pass, detail) => { results.push({ check: n, name, result: pass ? "PASS" : "FAIL", detail }); };
const heading = (t) => console.log(`\n=== ${t} ===`);

function run(cmd, cmdArgs, env = {}) {
  return new Promise((resolve) => {
    // One command string through the shell: on Windows npx is a .cmd file, which needs a shell.
    const child = spawn([cmd, ...cmdArgs].join(" "), { cwd: ROOT, stdio: "inherit", shell: true, env: { ...process.env, ...env } });
    child.on("close", (code) => resolve(code ?? 1));
  });
}

await rm(RESULTS, { recursive: true, force: true });
await mkdir(RESULTS, { recursive: true });

// ---------- private-details guard ----------
heading("Guard: private details");
const priv = await checkPrivate();
for (const f of priv.findings) console.log(`  ${f.file}:${f.line}  ${f.what}: ${f.match}`);
console.log(`Scanned ${priv.scanned} files in git; ${priv.findings.length} private detail(s).`);
record("guard", "no keys, emails, phones or home paths in git", priv.findings.length === 0, `${priv.scanned} files, ${priv.findings.length} findings`);

// ---------- 1a. clean build ----------
heading("Check 1a: astro build");
const buildCode = await run("npx", ["astro", "build"]);
record("1a", "astro build exits 0", buildCode === 0, `exit code ${buildCode}`);
if (buildCode !== 0) finish();

const pages = builtPages();
console.log(`Pages: ${pages.join(", ")}`);

// ---------- 2. design tokens ----------
heading("Check 2: design tokens");
const tokens = await checkTokens();
for (const p of tokens.problems) console.log(`  ${p.file}:${p.line}  ${p.what}: ${p.source}`);
console.log(`Scanned ${tokens.files} files under src/; ${tokens.problems.length} hard-coded colour or font value(s).`);
record(2, "colours and fonts only from tokens", tokens.problems.length === 0, `${tokens.files} files, ${tokens.problems.length} problems`);

// ---------- server for the browser checks ----------
const server = await preview({ root: ROOT, logLevel: "warn", server: { port: PORT, host: "127.0.0.1" } });

// ---------- 1b, 4, 5. Playwright ----------
const suites = [
  ["1b", "no console errors on load (3 viewports)", "tests/clean-load.spec.mjs"],
  [4, "reduced motion (3 viewports)", "tests/reduced-motion.spec.mjs"],
  [5, "screen sizes (10 widths)", "tests/screen-sizes.spec.mjs"],
];
for (const [n, name, file] of suites) {
  heading(`Check ${n}: ${name}`);
  const code = await run("npx", ["playwright", "test", file], { BASE_URL: BASE });
  record(n, name, code === 0, code === 0 ? "all tests passed" : `playwright exit code ${code}`);
}

// ---------- 3. Lighthouse ----------
heading("Check 3: Lighthouse");
try {
  const rows = await runLighthouse(BASE, pages, { runs });
  for (const r of rows) {
    record(3, `Lighthouse ${r.page}`, r.pass, `median performance ${r.performance} (need ${THRESHOLDS.performance}), accessibility ${r.accessibility} (need ${THRESHOLDS.accessibility}), ${runs} cold run(s)`);
  }
} catch (e) {
  record(3, "Lighthouse", false, `could not run: ${e.message}`);
}

await server.stop();
finish();

function finish() {
  heading("Summary");
  console.table(results);
  console.log(`Evidence: ${path.relative(ROOT, RESULTS)}/ (reduced-motion screenshots, Lighthouse reports)`);
  const failed = results.filter((r) => r.result === "FAIL").length;
  console.log(failed ? `npm run check: FAIL (${failed} failed)` : "npm run check: PASS");
  process.exit(failed ? 1 : 0);
}
