// Check 3 (SPEC.md): Lighthouse with its default mobile settings. Builds nothing:
// run `npm run proof:build` first. Serves proof/dist with Vite's preview server,
// runs Lighthouse on it several times, prints the scores and the median, and
// saves each report to footage/stage-3b/lighthouse/ (raw archive, not in git).
//
//   node lighthouse.mjs [--runs 3] [--url http://127.0.0.1:5182/] [--chrome <path>] [--label name]
//
// Browser: CHROME_PATH or --chrome, else the installed Google Chrome, else
// Playwright's headless shell. Each run also saves Lighthouse's final screenshot:
// look at it to confirm the 3D piece was drawn, so a score is never taken from a
// page whose canvas silently failed to start.

import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import { preview } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, "../footage/stage-3b/lighthouse");
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const runs = Number(opt("--runs", 3));

const candidates = [
  opt("--chrome"), process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  path.join(process.env.LOCALAPPDATA ?? "", "ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-win64/chrome-headless-shell.exe"),
].filter(Boolean);
const chromePath = candidates.find((p) => existsSync(p));

let server, url = opt("--url");
if (!url) {
  server = await preview({ configFile: path.join(HERE, "vite.config.js"), preview: { port: 5182, strictPort: true } });
  url = "http://127.0.0.1:5182/";
}

await mkdir(OUT, { recursive: true });
const label = opt("--label", "proof");
console.log(`Browser: ${chromePath}\nPage: ${url}\nEach run starts a fresh browser, so shader and HTTP caches are cold, like a first visit.\n`);

const rows = [];
for (let i = 1; i <= runs; i++) {
  const chrome = await chromeLauncher.launch({ chromePath, chromeFlags: ["--headless=new"] });
  const result = await lighthouse(url, { port: chrome.port, output: "html", onlyCategories: ["performance", "accessibility"], logLevel: "error" });
  await chrome.kill();
  const lhr = result.lhr;
  const a = lhr.audits;
  const row = {
    run: i,
    performance: Math.round(lhr.categories.performance.score * 100),
    accessibility: Math.round(lhr.categories.accessibility.score * 100),
    fcp: a["first-contentful-paint"].displayValue,
    lcp: a["largest-contentful-paint"].displayValue,
    tbt: a["total-blocking-time"].displayValue,
    cls: a["cumulative-layout-shift"].displayValue,
    si: a["speed-index"].displayValue,
    bytes: Math.round(a["total-byte-weight"].numericValue / 1024) + " KiB",
  };
  rows.push(row);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  await writeFile(path.join(OUT, `${label}_run-${i}_${stamp}.html`), result.report);
  // The final screenshot shows whether the kestrel was drawn.
  const shot = a["final-screenshot"]?.details?.data;
  if (shot) await writeFile(path.join(OUT, `${label}_run-${i}_${stamp}_final.jpg`), Buffer.from(shot.split(",")[1], "base64"));
}
console.table(rows);
const median = (k) => rows.map((r) => r[k]).sort((x, y) => x - y)[Math.floor(rows.length / 2)];
console.log(`Median performance ${median("performance")}, median accessibility ${median("accessibility")}. Check 3 needs at least 80 and 90.`);
console.log(`Reports: ${OUT}`);

if (server) await new Promise((r) => server.httpServer.close(r));
