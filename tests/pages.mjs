// Shared by the Playwright checks: which pages exist, and the viewports from SPEC.md.
// Pages are read from the build output, so every page that exists is checked
// without a list to keep up to date.

import { readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DIST = path.join(ROOT, "dist");
export const RESULTS = path.join(ROOT, "check-results");

/** Every built page as a URL path ("/", "/about/"), not counting 404 pages. */
export function builtPages() {
  if (!existsSync(DIST)) throw new Error("No dist/ folder: run astro build first (npm run check does).");
  const pages = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { if (entry.name !== "_astro") walk(full); continue; }
      if (entry.name !== "index.html") continue;
      const rel = path.relative(DIST, dir).split(path.sep).join("/");
      if (rel === "404") continue;
      pages.push(rel ? `/${rel}/` : "/");
    }
  };
  walk(DIST);
  return pages.sort();
}

/** A page path as a file name: "/" is "home", "/about/" is "about". */
export const pageName = (p) => p.replace(/^\/|\/$/g, "").replace(/\//g, "-") || "home";

// Viewports for screenshots and for checks 1 and 4 (SPEC.md, Checks).
export const VIEWPORTS = [
  { name: "desktop-2560", viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  { name: "desktop-1920", viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  { name: "phone-390", viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
];

// Check 5's widths, at a height of 900.
export const WIDTHS = [360, 390, 768, 1024, 1280, 1366, 1440, 1536, 1920, 2560];

/** Scrolls from top to bottom in steps of most of a screen, letting scroll scenes run. */
export async function scrollThrough(page, pause = 120) {
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const step = await page.evaluate(() => Math.round(innerHeight * 0.7));
  for (let y = 0; y <= total + step; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), Math.min(y, total));
    await page.waitForTimeout(pause);
  }
  await page.waitForTimeout(600);
}
