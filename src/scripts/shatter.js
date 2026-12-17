// Projects, the panel beside the write-up (stage 5c, items 6 and 7). When the stage
// image changes, the old image breaks into shards that fly into the kestrel's 13
// facets, then fly out again carrying the next image, which assembles: Home's
// transformation, in two dimensions. The shards are Home's own (kestrel/shards.js):
// each is one triangle with two shapes, its piece of a flat panel and its piece of
// one of the kestrel's facets. Before the first stage and after the last, the panel
// shows the kestrel itself.
//
// A 2D canvas, drawn only while a change is running, so it costs nothing at rest.
// Not used with reduced motion: projects.js then swaps the image without moving.

import { PARTS } from "./kestrel/mark.js";
import { toWorld, rng, panelTriangles, birdTriangles, banded, alignCorners, centroid } from "./kestrel/shards.js";

// Facet shades, the same as the favicon, About's kestrel and the solid 3D bird (DESIGN.md).
const SHADE = { head: "frost", "body-l": "frost", "body-r": "frost-dim", wing: "frost-dim", wing2: "haze", tip: "frost", "tail-l": "frost-dim", "tail-r": "haze", band: "ember" };
const shadeOf = (role, id) => SHADE[role === "body" || role === "tail" ? id : role];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// The bird in the mark's world units (kestrel/shards.js): about 5.9 wide, 5 tall, centred a little low.
const BIRD_H = 4.98, BIRD_DY = -0.09;

export function createShatter(screen, { images, colours, duration = 1.1 }) {
  const canvas = document.createElement("canvas");
  screen.append(canvas);
  const ctx = canvas.getContext("2d");

  // ---------- the shards, built once ----------
  const rand = rng(11);
  const cols = 14, rows = 8;
  const panel = banded(panelTriangles(cols, rows, rand), cols * 2, centroid);
  const bird = banded(birdTriangles(panel.length, rand), cols * 2, (t) => centroid(t.pts));
  const shards = panel.map((p, i) => {
    const b = bird[i];
    const pc = centroid(p);
    return {
      p, b: alignCorners(b.pts, p, 9 / 16), fill: colours[shadeOf(b.role, b.part)],
      // Left to right, as on Home, with some spread so the break looks physical.
      delay: clamp01((pc[0] + 0.5) * 0.75 + rand() * 0.25),
      spin: (rand() - 0.5) * 2.6,
      push: [pc[0] * (0.5 + rand()) + (rand() - 0.5) * 0.3, pc[1] * (0.5 + rand()) + (rand() - 0.5) * 0.3],
    };
  });
  const facets = PARTS.map((p) => ({ pts: p.pts.map(toWorld), fill: colours[shadeOf(p.role, p.id)] }));

  // ---------- size ----------
  let W = 1, H = 1, k = 1;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = screen.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
    canvas.width = W; canvas.height = H;
    k = (H * 0.8) / BIRD_H;
    if (!running) drawRest();
  };
  const toPanel = ([u, v]) => [(u + 0.5) * W, (0.5 - v) * H];
  const toBird = ([x, y]) => [W / 2 + x * k, H / 2 - (y - BIRD_DY) * k];

  // ---------- the images ----------
  const imgs = images.map((src) => { const im = new Image(); im.decoding = "async"; im.src = src; return im; });
  const decoded = imgs.map((im) => im.decode().catch(() => {}));

  // ---------- drawing ----------
  const path = (pts, grow = 0) => {
    const c = [(pts[0][0] + pts[1][0] + pts[2][0]) / 3, (pts[0][1] + pts[1][1] + pts[2][1]) / 3];
    ctx.moveTo(...out(pts[0], c, grow)); ctx.lineTo(...out(pts[1], c, grow)); ctx.lineTo(...out(pts[2], c, grow)); ctx.closePath();
  };
  // Pushes a corner away from the centre by `grow` pixels, so neighbouring pieces overlap and no seam shows.
  const out = ([x, y], [cx, cy], grow) => { if (!grow) return [x, y]; const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1; return [x + (dx / l) * grow, y + (dy / l) * grow]; };

  // One textured triangle: the source triangle of the image drawn into the destination triangle.
  function texTri(img, s, d) {
    const [[x0, y0], [x1, y1], [x2, y2]] = s, [[u0, v0], [u1, v1], [u2, v2]] = d;
    const den = x0 * y1 + y0 * x2 + x1 * y2 - y1 * x2 - y0 * x1 - x0 * y2;
    if (!den) return;
    const a = (u0 * y1 + y0 * u2 + u1 * y2 - y1 * u2 - y0 * u1 - u0 * y2) / den;
    const b = (x0 * u1 + u0 * x2 + x1 * u2 - u1 * x2 - u0 * x1 - x0 * u2) / den;
    const c = (x0 * y1 * u2 + y0 * u1 * x2 + u0 * x1 * y2 - u0 * y1 * x2 - y0 * x1 * u2 - x0 * u1 * y2) / den;
    const dd = (v0 * y1 + y0 * v2 + v1 * y2 - y1 * v2 - y0 * v1 - v0 * y2) / den;
    const e = (x0 * v1 + v0 * x2 + x1 * v2 - v1 * x2 - v0 * x1 - x0 * v2) / den;
    const f = (x0 * y1 * v2 + y0 * v1 * x2 + v0 * x1 * y2 - v0 * y1 * x2 - y0 * x1 * v2 - x0 * v1 * y2) / den;
    ctx.save();
    ctx.beginPath(); path(d, 0.4); ctx.clip();
    ctx.transform(a, dd, b, e, c, f);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  // Where shard `sh` is when it is `t` of the way from the panel (0) to the bird (1).
  function place(sh, t) {
    const pp = sh.p.map(toPanel), bp = sh.b.map(toBird);
    const lift = Math.sin(Math.PI * t);
    const ox = sh.push[0] * lift * W * 0.22, oy = -sh.push[1] * lift * H * 0.3;
    const pts = pp.map((q, i) => [q[0] + (bp[i][0] - q[0]) * t + ox, q[1] + (bp[i][1] - q[1]) * t + oy]);
    const ang = sh.spin * lift;
    if (!ang) return pts;
    const c = [(pts[0][0] + pts[1][0] + pts[2][0]) / 3, (pts[0][1] + pts[1][1] + pts[2][1]) / 3];
    const cs = Math.cos(ang), sn = Math.sin(ang);
    return pts.map(([x, y]) => [c[0] + (x - c[0]) * cs - (y - c[1]) * sn, c[1] + (x - c[0]) * sn + (y - c[1]) * cs]);
  }
  const srcOf = (sh, img) => sh.p.map(([u, v]) => [(u + 0.5) * img.naturalWidth, (0.5 - v) * img.naturalHeight]);

  function drawBird() {
    for (const f of facets) {
      ctx.beginPath(); const pts = f.pts.map(toBird);
      ctx.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]); ctx.closePath();
      ctx.fillStyle = f.fill; ctx.fill();
    }
  }
  function drawImageWhole(img) { ctx.drawImage(img, 0, 0, W, H); }

  // One shard in flight: its piece of the image, turning into its facet's shade near the bird, with a glass edge.
  function drawShard(sh, t, img) {
    const d = place(sh, t);
    if (t < 1) texTri(img, srcOf(sh, img), d);
    const solid = smooth(0.45, 1, t);
    ctx.beginPath(); path(d, t >= 1 ? 0.6 : 0.3);
    if (solid > 0) { ctx.globalAlpha = solid; ctx.fillStyle = sh.fill; ctx.fill(); ctx.globalAlpha = 1; }
    const edge = Math.sin(Math.PI * t);
    if (edge > 0.02) { ctx.globalAlpha = 0.45 * edge; ctx.strokeStyle = colours.frost; ctx.lineWidth = Math.max(1, W / 1400); ctx.stroke(); ctx.globalAlpha = 1; }
  }

  // The old image leaving: progress 0 (whole image) to 1 (the kestrel).
  function drawOut(img, s) {
    ctx.clearRect(0, 0, W, H);
    if (s >= 1) { drawBird(); return; }
    const local = shards.map((sh) => ease(clamp01((s - sh.delay * 0.45) / 0.55)));
    drawImageWhole(img);
    // Cut away the pieces that have left.
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); shards.forEach((sh, i) => { if (local[i] > 0) path(sh.p.map(toPanel), 0.75); }); ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    shards.forEach((sh, i) => { if (local[i] > 0) drawShard(sh, local[i], img); });
  }
  // The new image arriving: progress 0 (the kestrel) to 1 (whole image).
  function drawIn(img, s) {
    ctx.clearRect(0, 0, W, H);
    if (s <= 0) { drawBird(); return; }
    if (s >= 1) { drawImageWhole(img); return; }
    const local = shards.map((sh) => ease(clamp01((s - sh.delay * 0.45) / 0.55)));
    drawImageWhole(img);
    // Only the pieces that have landed show the new image so far.
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); shards.forEach((sh, i) => { if (local[i] < 1) path(sh.p.map(toPanel), 0.75); }); ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    shards.forEach((sh, i) => { if (local[i] < 1) drawShard(sh, 1 - local[i], img); });
  }

  // ---------- what is shown, and changes between ----------
  let shown = -1, target = -1, running = false;
  function drawRest() {
    ctx.clearRect(0, 0, W, H);
    if (shown < 0) drawBird(); else drawImageWhole(imgs[shown]);
  }
  const animate = (ms, draw) => new Promise((done) => {
    let start = null;
    const tick = (now) => {
      start ??= now;
      const t = clamp01((now - start) / ms);
      draw(t);
      if (t < 1) requestAnimationFrame(tick); else done();
    };
    requestAnimationFrame(tick);
  });
  async function run() {
    running = true;
    while (target !== shown) {
      const from = shown, to = target;
      await Promise.all([from >= 0 && decoded[from], to >= 0 && decoded[to]]);
      const full = duration * 1000;
      if (from >= 0 && to >= 0) {
        await animate(full * 0.5, (t) => drawOut(imgs[from], t));
        await animate(full * 0.08, () => drawBird());
        await animate(full * 0.5, (t) => drawIn(imgs[to], t));
      } else if (to >= 0) await animate(full * 0.6, (t) => drawIn(imgs[to], t));
      else await animate(full * 0.6, (t) => drawOut(imgs[from], t));
      shown = to;
    }
    running = false;
    drawRest();
  }

  new ResizeObserver(resize).observe(screen);
  resize();

  return {
    /** Shows image `i`, or the kestrel for -1. Changes run one after another; only the latest wish counts. */
    show(i) { target = i; if (!running) run(); },
  };
}
