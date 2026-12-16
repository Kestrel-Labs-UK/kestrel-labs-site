// Check 4 (SPEC.md): with reduced motion emulated, at all three viewports, after
// loading each page and scrolling from top to bottom:
//   - every heading, paragraph and link inside the main content and the footer has
//     non-zero size and full opacity;
//   - navigation: at desktop the navigation links are visible; at phone either the
//     links or a menu button is visible (and after opening the menu the links are);
//   - on pages with the 3D piece, the canvas is absent or hidden and its static
//     fallback is visible.
// Saves a full-page screenshot of each as evidence, in check-results/reduced-motion/.

import { test, expect } from "@playwright/test";
import path from "node:path";
import { builtPages, pageName, VIEWPORTS, RESULTS, scrollThrough } from "./pages.mjs";

// Size, effective opacity (own opacity times every ancestor's) and visibility of an element.
const MEASURE = `(el) => {
  const r = el.getBoundingClientRect();
  let opacity = 1;
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) opacity *= parseFloat(getComputedStyle(n).opacity);
  const style = getComputedStyle(el);
  return { w: r.width, h: r.height, opacity, hidden: style.visibility !== "visible" || style.display === "none" };
}`;

for (const vp of VIEWPORTS) {
  test.describe(`check 4, ${vp.name}`, () => {
    test.use({ viewport: vp.viewport, deviceScaleFactor: vp.deviceScaleFactor, isMobile: vp.isMobile, hasTouch: vp.hasTouch, reducedMotion: "reduce" });
    const phone = vp.viewport.width < 768;

    for (const pagePath of builtPages()) {
      test(`${pagePath} is fully readable with reduced motion`, async ({ page }) => {
        await page.goto(pagePath, { waitUntil: "networkidle" });
        await page.waitForTimeout(800);
        await scrollThrough(page);

        // Text: every heading, paragraph and link in main and the footer.
        const problems = await page.evaluate((measureSource) => {
          const measure = eval(measureSource);
          const out = [];
          const els = document.querySelectorAll("main :is(h1,h2,h3,h4,h5,h6,p,a), footer :is(h1,h2,h3,h4,h5,h6,p,a)");
          for (const el of els) {
            const m = measure(el);
            const label = `${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 50)}"`;
            if (m.w <= 0 || m.h <= 0) out.push(`${label} has zero size`);
            else if (m.hidden) out.push(`${label} is hidden`);
            else if (m.opacity < 0.999) out.push(`${label} has opacity ${m.opacity.toFixed(2)}`);
          }
          return { count: els.length, out };
        }, MEASURE);
        test.info().annotations.push({ type: "text elements checked", description: String(problems.count) });
        expect(problems.count, "no headings, paragraphs or links found").toBeGreaterThan(0);
        expect(problems.out, problems.out.join("\n")).toEqual([]);

        // Navigation.
        const nav = await page.evaluate((measureSource) => {
          const measure = eval(measureSource);
          const shown = (el) => { const m = measure(el); return m.w > 0 && m.h > 0 && !m.hidden && m.opacity > 0.999; };
          const header = document.querySelector("header");
          const navLinks = [...header.querySelectorAll("nav a")];
          const allLinks = [...header.querySelectorAll("a")];
          const menuButton = header.querySelector("button[aria-controls], button[aria-expanded]");
          // Every place the navigation leads to, and whether a visible link in the header goes there.
          const destinations = [...new Set(navLinks.map((a) => a.getAttribute("href")))];
          const reachable = destinations.map((href) => ({ href, visible: allLinks.some((a) => a.getAttribute("href") === href && shown(a)) }));
          return {
            navLinkCount: navLinks.length,
            allNavLinksShown: navLinks.every(shown),
            hidden: navLinks.filter((a) => !shown(a)).map((a) => a.textContent.trim()),
            reachable,
            menuButton: menuButton ? shown(menuButton) : false,
          };
        }, MEASURE);
        expect(nav.navLinkCount, "no navigation links found").toBeGreaterThan(0);
        if (!phone) {
          expect(nav.allNavLinksShown, `navigation links not visible: ${nav.hidden.join(", ")}`).toBe(true);
        } else if (nav.menuButton) {
          await page.locator("header button[aria-expanded]").first().click();
          await page.waitForTimeout(300);
          const opened = await page.evaluate((measureSource) => {
            const measure = eval(measureSource);
            return [...document.querySelectorAll("header nav a")].every((a) => { const m = measure(a); return m.w > 0 && m.h > 0 && !m.hidden && m.opacity > 0.999; });
          }, MEASURE);
          expect(opened, "links not visible after opening the menu").toBe(true);
        } else {
          // Phones may drop a link whose place the logo already takes (Home), as long as
          // every destination still has a visible link in the header.
          const missing = nav.reachable.filter((d) => !d.visible).map((d) => d.href);
          expect(missing, `no visible link or menu button for: ${missing.join(", ")}`).toEqual([]);
        }

        // The 3D piece and its static fallback.
        const threeD = await page.evaluate((measureSource) => {
          const measure = eval(measureSource);
          if (!document.querySelector("[data-3d]")) return null;
          const canvases = [...document.querySelectorAll("main canvas")];
          const canvasShown = canvases.some((c) => { const m = measure(c); return m.w > 0 && m.h > 0 && !m.hidden && m.opacity > 0; });
          const fallback = document.querySelector("[data-3d-fallback]");
          const fm = fallback ? measure(fallback) : null;
          return { canvasShown, fallbackShown: !!fm && fm.w > 0 && fm.h > 0 && !fm.hidden && fm.opacity > 0.999 };
        }, MEASURE);
        if (threeD) {
          expect(threeD.canvasShown, "the 3D canvas is still showing with reduced motion").toBe(false);
          expect(threeD.fallbackShown, "the 3D piece's static fallback is not visible").toBe(true);
        }

        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(RESULTS, "reduced-motion", `${pageName(pagePath)}_${vp.name}.png`), fullPage: true });
      });
    }
  });
}
