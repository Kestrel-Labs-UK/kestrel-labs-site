// Builds the shard set. Every shard is one triangle with two shapes:
//   - its piece of the kestrel mark (cut from the 13 facets in mark.js), and
//   - its piece of a flat panel that shows the real "before" site.
// The vertex shader moves each shard between the two, so the same few hundred
// pieces are the glass bird, the before page, and the solid 13-facet bird.

import { PARTS } from "./mark.js";

export const S = 0.06;          // mark units to world units: the mark is about 6 units wide
const CX = 50, CY = 46;         // centre of the mark in its own units
export const toWorld = ([x, y]) => [(x - CX) * S, -(y - CY) * S];

// How far each part travels when the solid bird comes apart (A's exploded view),
// and how thick each part is once the shards have fused.
const LIFT = { head: 2.6, tip: 1.8, wing2: 1.05, wing: 0.35, body: -0.45, tail: -1.4, band: -2.3 };
const DEPTH = { head: 0.34, body: 0.46, wing: 0.22, wing2: 0.17, tip: 0.15, tail: 0.24, band: 0.24 };

export function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const area2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
export const centroid = (t) => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3];
const ccw = (t) => (area2(...t) < 0 ? [t[0], t[2], t[1]] : t);

// Part centres and exploded offsets, for the callouts.
export const PART_INFO = Object.fromEntries(PARTS.map((p) => {
  const pts = p.pts.map(toWorld);
  const c = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]);
  return [p.id, { role: p.role, centre: c, lift: [c[0] * 0.14, c[1] * 0.1, LIFT[p.role]] }];
}));

// The panel: a jittered grid, each cell cut on a random diagonal. Coordinates are
// -0.5..0.5 on both axes (y up); the shader scales them to the panel's size.
export function panelTriangles(cols, rows, rand) {
  const grid = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const edgeX = i === 0 || i === cols, edgeY = j === 0 || j === rows;
      const jx = edgeX ? 0 : (rand() - 0.5) * 0.6 / cols, jy = edgeY ? 0 : (rand() - 0.5) * 0.6 / rows;
      grid.push([i / cols - 0.5 + jx, 0.5 - j / rows + jy]);
    }
  }
  const at = (i, j) => grid[j * (cols + 1) + i];
  const tris = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      if (rand() < 0.5) tris.push(ccw([a, b, c]), ccw([a, c, d]));
      else tris.push(ccw([a, b, d]), ccw([b, c, d]));
    }
  }
  return tris;
}

// The bird: the 13 facets as triangles, then the biggest piece is split along its
// longest edge, again and again, until there are exactly `count` shards.
export function birdTriangles(count, rand) {
  const tris = [];
  for (const part of PARTS) {
    const pts = part.pts.map(toWorld);
    for (let i = 1; i < pts.length - 1; i++) tris.push({ pts: ccw([pts[0], pts[i], pts[i + 1]]), part: part.id, role: part.role });
  }
  while (tris.length < count) {
    let best = 0, bestScore = -1;
    for (let i = 0; i < tris.length; i++) {
      const s = Math.abs(area2(...tris[i].pts)) * (0.8 + rand() * 0.4);
      if (s > bestScore) { bestScore = s; best = i; }
    }
    const t = tris[best];
    const [a, b, c] = t.pts;
    const edges = [[a, b, c], [b, c, a], [c, a, b]].sort((x, y) => Math.hypot(y[1][0] - y[0][0], y[1][1] - y[0][1]) - Math.hypot(x[1][0] - x[0][0], x[1][1] - x[0][1]));
    const [p, q, r] = edges[0];
    const k = 0.4 + rand() * 0.2;
    const m = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    tris.splice(best, 1, { ...t, pts: ccw([p, m, r]) }, { ...t, pts: ccw([m, q, r]) });
  }
  return tris;
}

// Sort into bands top to bottom, then left to right inside each band, so a
// shard's two shapes sit in roughly the same place: the morph reads as the page
// breaking up and re-forming, not as noise.
export function banded(list, bandSize, pos) {
  const byY = [...list].sort((a, b) => pos(b)[1] - pos(a)[1]);
  const out = [];
  for (let i = 0; i < byY.length; i += bandSize) out.push(...byY.slice(i, i + bandSize).sort((a, b) => pos(a)[0] - pos(b)[0]));
  return out;
}

// Turn the bird triangle's corner order so each corner meets the nearest panel corner.
export function alignCorners(birdPts, panelPts, aspect) {
  const norm = (pts, sx, sy) => { const c = centroid(pts); const v = pts.map(([x, y]) => [(x - c[0]) * sx, (y - c[1]) * sy]); const s = Math.max(...v.map((q) => Math.hypot(...q))) || 1; return v.map(([x, y]) => [x / s, y / s]); };
  const pb = norm(birdPts, 1, 1), pp = norm(panelPts, 1, aspect);
  let best = birdPts, bestD = Infinity;
  for (let r = 0; r < 3; r++) {
    let d = 0;
    for (let i = 0; i < 3; i++) { const q = pb[(i + r) % 3]; d += (q[0] - pp[i][0]) ** 2 + (q[1] - pp[i][1]) ** 2; }
    if (d < bestD) { bestD = d; best = [0, 1, 2].map((i) => birdPts[(i + r) % 3]); }
  }
  return best;
}

export function buildShards({ phone, colours, seed = 7 }) {
  const rand = rng(seed);
  const cols = phone ? 8 : 20, rows = phone ? 15 : 11;
  const aspect = phone ? 844 / 390 : 9 / 16; // panel height / width
  const panel = banded(panelTriangles(cols, rows, rand), cols * 2, (t) => centroid(t));
  const bird = banded(birdTriangles(panel.length, rand), cols * 2, (t) => centroid(t.pts));
  const N = panel.length;

  const birdAB = new Float32Array(N * 4), panelAB = new Float32Array(N * 4), cx = new Float32Array(N * 4);
  const misc = new Float32Array(N * 4), tint = new Float32Array(N * 3), partColour = new Float32Array(N * 3);
  const partLift = new Float32Array(N * 4), scatter = new Float32Array(N * 3), axis = new Float32Array(N * 3), tilt = new Float32Array(N * 4);
  const homes = new Float32Array(N * 2);

  const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const { frost, frostDim, haze, ember, dusk } = colours;
  const solidFor = { head: frost, "body-l": frost, "body-r": frostDim, wing: frostDim, wing2: haze, tip: frost, "tail-l": frostDim, "tail-r": haze, band: ember };

  for (let i = 0; i < N; i++) {
    const p = panel[i], b = bird[i];
    const bp = alignCorners(b.pts, p, aspect);
    birdAB.set([bp[0][0], bp[0][1], bp[1][0], bp[1][1]], i * 4);
    panelAB.set([p[0][0], p[0][1], p[1][0], p[1][1]], i * 4);
    cx.set([p[2][0], p[2][1], bp[2][0], bp[2][1]], i * 4);
    const g = centroid(bp), pc = centroid(p);
    homes.set(g, i * 2);

    const flutter = b.role === "tip" || b.role === "wing2" ? 1 : b.role === "wing" ? 0.4 : 0;
    const delay = (pc[0] + 0.5) * 0.7 + rand() * 0.3;
    misc.set([0.09 * (0.6 + rand() * 0.8), flutter, delay, (rand() - 0.5) * 9], i * 4);

    const t = b.role === "band" ? ember.clone().multiplyScalar(1.7) : frost.clone().lerp(haze, rand() * 0.3).multiplyScalar(1.05 + rand() * 0.25);
    tint.set([t.r, t.g, t.b], i * 3);
    // Body and tail halves take two shades, so the solid bird reads as facets.
    const key = b.role === "body" || b.role === "tail" ? `${b.role}-${b.part.slice(-1)}` : b.role;
    const sc = solidFor[key] ?? dusk;
    partColour.set([sc.r, sc.g, sc.b], i * 3);
    const info = PART_INFO[b.part];
    partLift.set([...info.lift, DEPTH[b.role]], i * 4);

    const dir = unit(g[0] + (rand() - 0.5) * 2, g[1] + (rand() - 0.5) * 2, (rand() - 0.25) * 6);
    const len = 2.5 + rand() * 4;
    scatter.set([dir[0] * len, dir[1] * len, dir[2] * len], i * 3);
    axis.set(unit(rand() - 0.5, rand() - 0.5, rand() - 0.5), i * 3);
    tilt.set([...unit(rand() - 0.5, rand() - 0.5, 0), 0.12 + rand() * 0.22], i * 4);
  }

  return { N, aspect, homes, roles: bird.map((b) => b.role), attributes: { aBirdAB: [birdAB, 4], aPanelAB: [panelAB, 4], aCx: [cx, 4], aMisc: [misc, 4], aTint: [tint, 3], aPartColor: [partColour, 3], aPartLift: [partLift, 4], aScatter: [scatter, 3], aAxis: [axis, 3], aTilt: [tilt, 4] } };
}

// One prism, drawn once per shard. position = (corner 0..2, side +1 front / -1 back, face 0 cap / 1..3 side edge).
export function prismPositions() {
  const v = [];
  v.push([0, 1, 0], [1, 1, 0], [2, 1, 0], [0, -1, 0], [2, -1, 0], [1, -1, 0]);
  for (let k = 0; k < 3; k++) {
    const p = k, q = (k + 1) % 3, t = k + 1;
    v.push([p, 1, t], [p, -1, t], [q, -1, t], [p, 1, t], [q, -1, t], [q, 1, t]);
  }
  return new Float32Array(v.flat());
}
