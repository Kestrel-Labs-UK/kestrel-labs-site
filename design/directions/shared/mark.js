// The Kestrel Labs mark: a kestrel seen from above, wings spread, built from
// flat facets. Every direction draws the same geometry its own way (solid
// facets, outlines, 3D pieces). Coordinates sit in a 100 x 100 box, nose up.
//
// Each part has a name and a `role`, so a direction can colour or move the
// parts separately (the tail band is the kestrel's black tail bar).

const L = (pts) => pts;
const mirror = (pts) => pts.map(([x, y]) => [100 - x, y]);

const leftParts = [
  { id: "body-l", role: "body", pts: L([[50, 14], [43.5, 24], [45.5, 54], [50, 60]]) },
  { id: "wing-in-l", role: "wing", pts: L([[43.5, 24], [21, 26], [44.8, 44]]) },
  { id: "wing-mid-l", role: "wing2", pts: L([[21, 26], [24, 41], [44.8, 44]]) },
  { id: "wing-tip-l", role: "tip", pts: L([[21, 26], [1, 42], [24, 41]]) },
  { id: "tail-l", role: "tail", pts: L([[45.5, 54], [50, 60], [50, 82], [42, 79]]) },
  { id: "band-l", role: "band", pts: L([[42, 79], [50, 82], [50, 89], [41.4, 84.5]]) },
];

export const PARTS = [
  { id: "head", role: "head", pts: [[50, 6], [54.5, 11.5], [50, 17], [45.5, 11.5]] },
  ...leftParts,
  ...leftParts.map((p) => ({ ...p, id: p.id.replace(/-l$/, "-r"), pts: mirror(p.pts) })),
];

// SVG markup for the mark. `fill` maps a role to a fill value (a CSS colour,
// var() or currentColor); `stroke` draws outlines instead of or as well as fills.
export function markSVG({ fill = () => "currentColor", stroke = null, strokeWidth = 0.6, className = "", title = "Kestrel Labs" } = {}) {
  const polys = PARTS.map((p) => {
    const f = fill(p.role, p);
    const s = stroke ? ` stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"` : "";
    return `<polygon data-part="${p.id}" data-role="${p.role}" points="${p.pts.map((q) => q.join(",")).join(" ")}" fill="${f}"${s}/>`;
  }).join("");
  return `<svg class="${className}" viewBox="0 0 100 92" role="img" aria-label="${title}">${polys}</svg>`;
}
