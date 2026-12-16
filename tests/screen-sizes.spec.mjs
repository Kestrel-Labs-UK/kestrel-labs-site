// Check 5 (SPEC.md): each page at widths 360 to 2560, at a height of 900, must not
// be wider than the window, so nothing spills off the side.
//
// Two tests per width. The page must not scroll sideways. And because the body
// clips sideways overflow (so a spill would be cut off rather than scroll), no
// visible text, link or image may reach past either edge of the window.

import { test, expect } from "@playwright/test";
import { builtPages, WIDTHS } from "./pages.mjs";

for (const pagePath of builtPages()) {
  test.describe(`check 5, ${pagePath}`, () => {
    for (const width of WIDTHS) {
      test(`fits at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(pagePath, { waitUntil: "networkidle" });
        await page.waitForTimeout(1200);

        const result = await page.evaluate(() => {
          const W = window.innerWidth;
          const docWidth = document.documentElement.scrollWidth;
          window.scrollTo(9999, window.scrollY);
          const scrolledSideways = window.scrollX;
          window.scrollTo(0, window.scrollY);

          const spills = [];
          for (const el of document.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,a,li,img,picture,button,strong,span,svg")) {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            let opacity = 1;
            for (let n = el; n && n.nodeType === 1; n = n.parentElement) opacity *= parseFloat(getComputedStyle(n).opacity);
            const style = getComputedStyle(el);
            if (opacity === 0 || style.visibility !== "visible" || style.display === "none") continue;
            // Visually hidden text for screen readers is 1px and clipped on purpose.
            if (r.width <= 1 && r.height <= 1) continue;
            if (r.right > W + 1 || r.left < -1) {
              spills.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : ""} "${(el.textContent || "").trim().slice(0, 40)}" spans ${Math.round(r.left)} to ${Math.round(r.right)}`);
            }
          }
          return { W, docWidth, scrolledSideways, spills: spills.slice(0, 10) };
        });

        expect(result.docWidth, `page is ${result.docWidth}px wide in a ${result.W}px window`).toBeLessThanOrEqual(result.W);
        expect(result.scrolledSideways, "page scrolls sideways").toBe(0);
        expect(result.spills, `past the window's edge:\n${result.spills.join("\n")}`).toEqual([]);
      });
    }
  });
}
