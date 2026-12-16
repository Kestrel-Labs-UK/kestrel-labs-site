// Writes the Kestrel Labs logo SVGs from the mark's geometry (directions/shared/mark.js),
// so the logo, the 3D kestrel and the site's inline marks can never drift apart.
// Colours are tokens or currentColor only (SPEC.md, check 2): place the SVG inline
// in a page that loads tokens.css. Run from design/:  node logo/build-logos.mjs

import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PARTS } from "../directions/shared/mark.js";
import { birdTriangles, rng, S } from "../proof/shards.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const pts = (list) => list.map(([x, y]) => `${+x.toFixed(2)},${+y.toFixed(2)}`).join(" ");

// The outline: the mark's silhouette in five closed shapes, plus the tail band filled in ember.
const OUTLINE = [
  [[50, 6], [54.5, 11.5], [50, 17], [45.5, 11.5]],
  [[50, 14], [43.5, 24], [45.5, 54], [50, 60], [54.5, 54], [56.5, 24]],
  [[43.5, 24], [21, 26], [1, 42], [24, 41], [44.8, 44]],
  [[56.5, 24], [79, 26], [99, 42], [76, 41], [55.2, 44]],
  [[45.5, 54], [50, 60], [54.5, 54], [58, 79], [58.6, 84.5], [50, 89], [41.4, 84.5], [42, 79]],
];
const BAND = [[42, 79], [50, 82], [58, 79], [58.6, 84.5], [50, 89], [41.4, 84.5]];

const outline = (strokeWidth = 2.4) => `<g class="mark-lines" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linejoin="round">
${OUTLINE.map((p) => `  <polygon points="${pts(p)}"/>`).join("\n")}
</g>
<polygon class="mark-band" fill="var(--color-ember)" points="${pts(BAND)}"/>`;

// Solid facets: the 13 pieces in the shades the 3D kestrel takes when it fuses.
const FACET = { head: "frost", "body-l": "frost", "body-r": "frost-dim", wing: "frost-dim", wing2: "haze", tip: "frost", "tail-l": "frost-dim", "tail-r": "haze", band: "ember" };
const facets = () => PARTS.map((p) => {
  const key = p.role === "body" || p.role === "tail" ? p.id : p.role;
  return `  <polygon data-part="${p.id}" fill="var(--color-${FACET[key]})" points="${pts(p.pts)}"/>`;
}).join("\n");

// Shards: the mark cut the same way as the 3D glass, each piece slightly shrunk so
// the cuts show, in currentColor at varied strength; the tail band stays ember.
const shards = (count = 56) => {
  const rand = rng(3);
  return birdTriangles(count, rand).map((t) => {
    const p = t.pts.map(([x, y]) => [x / S + 50, -y / S + 46]);
    const c = [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3];
    const shrunk = p.map(([x, y]) => [c[0] + (x - c[0]) * 0.86, c[1] + (y - c[1]) * 0.86]);
    const fill = t.role === "band" ? `fill="var(--color-ember)"` : `fill="currentColor" fill-opacity="${(0.5 + rand() * 0.5).toFixed(2)}"`;
    return `  <polygon ${fill} points="${pts(shrunk)}"/>`;
  }).join("\n");
};

const svg = (viewBox, body, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="${label}">
${body}
</svg>
`;

// Lockup: mark beside the wordmark. The wordmark is live text in the display font
// (Unbounded), set like the site's navigation; it needs that font on the page.
const lockup = (markBody) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 0 520 92" role="img" aria-label="Kestrel Labs">
<g>${markBody}</g>
<text x="128" y="60" fill="currentColor" textLength="388" lengthAdjust="spacingAndGlyphs" style="font-family: var(--font-display); font-weight: var(--weight-wordmark); font-size: 44px; letter-spacing: var(--tracking-wordmark); text-transform: uppercase;">Kestrel Labs</text>
</svg>
`;

const files = {
  "mark-outline.svg": svg("-2 0 104 92", outline(), "Kestrel Labs"),
  "mark-outline-large.svg": svg("-2 0 104 92", outline(0.8), "Kestrel Labs"),
  "mark-facets.svg": svg("0 0 100 92", facets(), "Kestrel Labs"),
  "mark-shards.svg": svg("0 0 100 92", shards(), "Kestrel Labs"),
  "lockup-outline.svg": lockup(outline()),
};
for (const [name, body] of Object.entries(files)) {
  await writeFile(path.join(HERE, name), body);
  console.log(`logo/${name}`);
}
