// Writes public/favicon.svg: the mark's 13 solid facets on a night square.
// A browser tab cannot read the page's tokens, so the favicon needs literal
// colours; this script takes them from src/styles/tokens.css, so every hex value
// still comes from one place (design/DESIGN.md, Logo). Run: npm run favicon

import { readFile, writeFile } from "node:fs/promises";
import { PARTS } from "../src/scripts/kestrel/mark.js";

const tokens = await readFile(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
const colour = (name) => {
  const m = tokens.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{3,8})`));
  if (!m) throw new Error(`--color-${name} not found in tokens.css`);
  return m[1];
};

// The same facet shades as design/logo/mark-facets.svg and the solid 3D bird.
const FACET = { head: "frost", "body-l": "frost", "body-r": "frost-dim", wing: "frost-dim", wing2: "haze", tip: "frost", "tail-l": "frost-dim", "tail-r": "haze", band: "ember" };
const facets = PARTS.map((p) => {
  const key = p.role === "body" || p.role === "tail" ? p.id : p.role;
  return `  <polygon fill="${colour(FACET[key])}" points="${p.pts.map((q) => q.join(",")).join(" ")}"/>`;
}).join("\n");

// Mark centred on a rounded square, with clear space of about a tenth each side.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -10 124 124">
  <rect x="-12" y="-10" width="124" height="124" rx="26" fill="${colour("night")}"/>
${facets}
</svg>
`;
await writeFile(new URL("../public/favicon.svg", import.meta.url), svg);
console.log("Wrote public/favicon.svg");
