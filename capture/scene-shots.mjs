// Screenshots of a scroll-driven page at chosen scroll points, at the three
// check viewports. A full-page screenshot of a page with pinned scenes shows
// only one moment of each scene; this shows the moments that matter.
//
//   node scene-shots.mjs <url> <out-folder> [--at 0,1.3,2.9] [--name label] [--only desktop-2560|desktop-1920|phone] [--reduced]
//
// --at is a list of scroll positions in screen heights (1 = one window height
// down). Default: 0. After each scroll the script waits for smoothing to settle.

import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const VIEWPORTS = {
  "desktop-2560": { viewport: { width: 2560, height: 1440 }, scale: 1, mobile: false },
  "desktop-1920": { viewport: { width: 1920, height: 1080 }, scale: 1, mobile: false },
  phone: { viewport: { width: 390, height: 844 }, scale: 3, mobile: true },
};

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const TAKES_VALUE = ["--at", "--name", "--only"];
const [url, outDir] = args.filter((a, i) => !a.startsWith("--") && !TAKES_VALUE.includes(args[i - 1]));
if (!url || !outDir) { console.error("Usage: node scene-shots.mjs <url> <out-folder> [--at 0,1.3] [--name label] [--only key] [--reduced]"); process.exit(1); }
const at = opt("--at", "0").split(",").map(Number);
const name = opt("--name", "shot");
const only = opt("--only", null);
const reduced = args.includes("--reduced");

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [key, vp] of Object.entries(VIEWPORTS)) {
  if (only && only !== key) continue;
  const page = await browser.newPage({ viewport: vp.viewport, deviceScaleFactor: vp.scale, isMobile: vp.mobile, hasTouch: vp.mobile, reducedMotion: reduced ? "reduce" : "no-preference" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(`${m.type()}: ${m.text()}`); });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  for (const y of at) {
    await page.evaluate((h) => window.scrollTo(0, h * window.innerHeight), y);
    await page.waitForTimeout(y === at[0] ? 1500 : 2600);
    const file = path.join(outDir, `${name}_${key}_at-${String(y).replace(".", "_")}${reduced ? "_reduced" : ""}.png`);
    await page.screenshot({ path: file });
    console.log(file);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log(`${key}: ${errors.length} console errors or warnings${errors.length ? ": " + errors.join(" | ") : ""}; sideways overflow ${overflow}px`);
  await page.close();
}
await browser.close();
