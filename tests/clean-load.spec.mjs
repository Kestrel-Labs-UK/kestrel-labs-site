// Check 1, the browser half (SPEC.md): loading each page produces no errors in the
// browser console, at the three check viewports. The build half (astro build
// exits 0) is run by scripts/check.mjs before this. The page is also scrolled to
// the bottom, so scroll scenes, the 3D piece and the islands all run.

import { test, expect } from "@playwright/test";
import { builtPages, VIEWPORTS, scrollThrough } from "./pages.mjs";

for (const vp of VIEWPORTS) {
  test.describe(`check 1, ${vp.name}`, () => {
    test.use({ viewport: vp.viewport, deviceScaleFactor: vp.deviceScaleFactor, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
    for (const pagePath of builtPages()) {
      test(`${pagePath} loads with no console errors`, async ({ page }) => {
        const errors = [];
        const listen = (source) => (m) => { if (m.type() === "error") errors.push(`${source}: ${m.text()}`); };
        page.on("console", listen("page"));
        page.on("pageerror", (e) => errors.push(`page error: ${e.message}`));
        page.on("worker", (w) => w.on("console", listen("worker")));
        page.on("requestfailed", (r) => errors.push(`request failed: ${r.url()} (${r.failure()?.errorText})`));
        page.on("response", (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`); });

        await page.goto(pagePath, { waitUntil: "networkidle" });
        await page.waitForTimeout(2000);
        await scrollThrough(page);

        // Information, not a pass condition: did the 3D piece start (or fall back cleanly)?
        const threeD = await page.evaluate(() => {
          const c = document.querySelector("canvas#kestrel");
          if (!c) return "no 3D on this page";
          if (c.classList.contains("ready")) return "3D running";
          return document.documentElement.classList.contains("no-webgl") ? "no WebGL, fallback shown" : "3D not started";
        });
        test.info().annotations.push({ type: "3D", description: threeD });

        expect(errors, errors.join("\n")).toEqual([]);
      });
    }
  });
}
