// Check 3 (SPEC.md): Lighthouse with its default mobile settings on each page:
// performance at least 80, accessibility at least 90.
//
// Each run starts a fresh browser, so shader and HTTP caches are cold, like a
// first visit (a warm shader cache flattered the score in stage 3b). Three runs
// per page; the median counts. Reports and Lighthouse's final screenshot (look at
// it to confirm the 3D was drawn) go to check-results/lighthouse/.
//
//   node scripts/lighthouse.mjs <base-url> [--runs 3]       (a server must be running)
// Browser: CHROME_PATH, else the installed Google Chrome, else Playwright's Chromium.

import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RESULTS, pageName } from "../tests/pages.mjs";

export const THRESHOLDS = { performance: 80, accessibility: 90 };

function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    path.join(process.env.LOCALAPPDATA ?? "", "ms-playwright/chromium-1259/chrome-win64/chrome.exe"),
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p));
}

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/** Runs Lighthouse on each page; returns one row per page with the median scores. */
export async function runLighthouse(baseUrl, pages, { runs = 3, log = console.log } = {}) {
  const out = path.join(RESULTS, "lighthouse");
  await mkdir(out, { recursive: true });
  const browser = chromePath();
  log(`Lighthouse ${runs} cold runs per page, default mobile settings. Browser: ${browser}`);
  const rows = [];
  for (const pagePath of pages) {
    const url = new URL(pagePath, baseUrl).href;
    const each = [];
    for (let i = 1; i <= runs; i++) {
      const chrome = await chromeLauncher.launch({ chromePath: browser, chromeFlags: ["--headless=new"] });
      try {
        const result = await lighthouse(url, { port: chrome.port, output: "html", onlyCategories: ["performance", "accessibility"], logLevel: "error" });
        const { lhr } = result;
        const a = lhr.audits;
        const run = {
          performance: Math.round(lhr.categories.performance.score * 100),
          accessibility: Math.round(lhr.categories.accessibility.score * 100),
          fcp: a["first-contentful-paint"].displayValue,
          lcp: a["largest-contentful-paint"].displayValue,
          tbt: a["total-blocking-time"].displayValue,
          cls: a["cumulative-layout-shift"].displayValue,
        };
        each.push(run);
        log(`  ${pagePath} run ${i}: performance ${run.performance}, accessibility ${run.accessibility}, FCP ${run.fcp}, LCP ${run.lcp}, TBT ${run.tbt}, CLS ${run.cls}`);
        const file = path.join(out, `${pageName(pagePath)}_run-${i}`);
        await writeFile(`${file}.html`, result.report);
        const shot = a["final-screenshot"]?.details?.data;
        if (shot) await writeFile(`${file}_final.jpg`, Buffer.from(shot.split(",")[1], "base64"));
        const failed = lhr.categories.accessibility.auditRefs
          .filter((r) => r.weight > 0 && lhr.audits[r.id].score !== null && lhr.audits[r.id].score < 1)
          .map((r) => r.id);
        if (failed.length) log(`    accessibility audits not passed: ${failed.join(", ")}`);
      } finally {
        await chrome.kill();
      }
    }
    const performance = median(each.map((r) => r.performance));
    const accessibility = median(each.map((r) => r.accessibility));
    rows.push({ page: pagePath, performance, accessibility, pass: performance >= THRESHOLDS.performance && accessibility >= THRESHOLDS.accessibility });
  }
  return rows;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const base = args.find((a) => !a.startsWith("--"));
  const runsAt = args.indexOf("--runs");
  if (!base) { console.error("Usage: node scripts/lighthouse.mjs <base-url> [--runs 3]"); process.exit(2); }
  const { builtPages } = await import("../tests/pages.mjs");
  const rows = await runLighthouse(base, builtPages(), { runs: runsAt >= 0 ? Number(args[runsAt + 1]) : 3 });
  console.table(rows);
  process.exit(rows.every((r) => r.pass) ? 0 : 1);
}
