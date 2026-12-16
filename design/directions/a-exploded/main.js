// Direction A: exploded view.
// The kestrel mark is extruded into thirteen solid pieces. It banks gently
// with the pointer; scrolling turns it to a three-quarter view and pulls the
// pieces apart, and a callout names the tool behind each piece.

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { PARTS } from "../shared/mark.js";
import { gsap, ScrollTrigger, startScroll, pointer, reducedMotion } from "../shared/motion.js";

startScroll();

// ---------- page entrance: one orchestrated moment ----------
if (!reducedMotion) {
  gsap.timeline({ defaults: { ease: "expo.out" } })
    .from(".hero-title .line > span", { yPercent: 105, duration: 1.15, stagger: 0.07 })
    .from(".hero-foot", { autoAlpha: 0, y: 14, duration: 0.9 }, 0.35)
    .from(".brand-mark polygon", { autoAlpha: 0, scale: 0.4, svgOrigin: "50 46", duration: 0.8, stagger: 0.025 }, 0.05);
}

if (!reducedMotion) initBird();

function initBird() {
  const canvas = document.getElementById("bird");
  const css = getComputedStyle(document.documentElement);
  const token = (name) => new THREE.Color(css.getPropertyValue(name).trim());

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  camera.position.set(0, 0, 15);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-4, 6, 8);
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0x8a94a3, 0.35));

  // Colours come from the page's tokens, so the 3D and the SVG logo match.
  const ink = token("--ink"), slate = token("--slate"), cere = token("--cere");
  const mid = ink.clone().lerp(slate, 0.45);
  const colourFor = { head: ink, body: ink, tip: ink, wing: mid, tail: mid, wing2: slate, band: cere };
  const depthFor = { head: 0.34, body: 0.46, wing: 0.22, wing2: 0.17, tip: 0.15, tail: 0.24, band: 0.24 };
  // How far each piece travels when the bird comes apart: z is toward the viewer.
  // Pieces separate in layers along the depth axis, like an exploded product drawing.
  const liftFor = { head: 2.6, tip: 1.8, wing2: 1.05, wing: 0.35, body: -0.45, tail: -1.4, band: -2.3 };

  const S = 0.06; // mark units to world units: the mark is 6 units wide
  const root = new THREE.Group();   // placement on the page (scroll)
  const tilt = new THREE.Group();   // pointer
  const bird = new THREE.Group();   // hover bob
  scene.add(root); root.add(tilt); tilt.add(bird);

  const pieces = PARTS.map((part, i) => {
    const pts = part.pts.map(([x, y]) => new THREE.Vector2((x - 50) * S, -(y - 46) * S));
    const c = pts.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(pts.length);
    const shape = new THREE.Shape(pts.map((p) => p.clone().sub(c)));
    const depth = depthFor[part.role];
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3, curveSegments: 1 });
    geo.translate(0, 0, -depth / 2);
    const mat = new THREE.MeshStandardMaterial({ color: colourFor[part.role], roughness: part.role === "band" ? 0.4 : 0.34, metalness: 0.02 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(c.x, c.y, 0);
    bird.add(mesh);
    const side = part.id.endsWith("-r") ? 1 : part.id.endsWith("-l") ? -1 : 0;
    const spread = new THREE.Vector3(c.x * 0.14, c.y * 0.1, liftFor[part.role]);
    const spin = new THREE.Euler((i % 3 - 1) * 0.04, side * 0.05, side * 0.04);
    return { part, mesh, rest: mesh.position.clone(), spread, spin };
  });

  // Each callout follows one piece.
  const anchors = { head: "head", body: "body-l", wing: "wing-in-r", tip: "wing-tip-r", band: "band-r" };
  const threshold = { head: 0.25, body: 0.38, wing: 0.5, tip: 0.62, band: 0.74 };
  const linesSvg = document.querySelector(".callout-lines");
  const callouts = [...document.querySelectorAll(".callout")].map((el) => {
    const key = el.dataset.part;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("r", "4");
    linesSvg.append(line, dot);
    return { el, key, line, dot, piece: pieces.find((p) => p.part.id === anchors[key]) };
  });

  // ---------- layout ----------
  let W = 0, H = 0, phone = false, viewW = 1, viewH = 1;
  function resize() {
    W = innerWidth; H = innerHeight; phone = W < 760;
    renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    viewH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    viewW = viewH * camera.aspect;
  }
  resize();
  addEventListener("resize", resize);

  // Two poses: hero (bird to the right, banking) and scene (three-quarter view, centred).
  const fit = () => Math.min(1.15, (viewW * (phone ? 0.86 : 0.42)) / 6);
  const poses = {
    hero: () => phone
      ? { x: 0, y: viewH * 0.2, s: fit(), rx: -0.35, ry: -0.25, rz: 0.08 }
      : { x: viewW * 0.21, y: viewH * 0.0, s: fit(), rx: -0.42, ry: -0.38, rz: 0.12 },
    scene: () => phone
      ? { x: -viewW * 0.04, y: viewH * 0.1, s: fit() * 0.7, rx: -0.5, ry: 0.85, rz: 0.04 }
      : { x: viewW * 0.1, y: viewH * 0.0, s: fit() * 0.8, rx: -0.5, ry: 0.85, rz: 0.04 },
  };

  // ---------- scroll ----------
  const state = { p: 0 };
  ScrollTrigger.create({
    trigger: ".stage", start: "top top", end: "bottom bottom", scrub: 0.7,
    onUpdate: (self) => { state.p = self.progress; },
  });
  // Scrub smoothing is applied by tweening state.p; read it each frame.
  const smooth = { p: 0 };

  const ptr = pointer({ ease: 0.06 });
  const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const v = new THREE.Vector3();
  const centre = new THREE.Vector3();
  let first = true;

  gsap.ticker.add((time) => {
    smooth.p += (state.p - smooth.p) * 0.12;
    const p = smooth.p;
    const move = smoothstep(0.02, 0.3, p);
    const apart = smoothstep(0.2, 0.62, p);

    const a = poses.hero(), b = poses.scene();
    const lerp = (k) => a[k] + (b[k] - a[k]) * move;
    root.position.set(lerp("x"), lerp("y"), 0);
    root.scale.setScalar(lerp("s"));
    root.rotation.set(lerp("rx"), lerp("ry"), lerp("rz"));

    tilt.rotation.y = ptr.x * 0.28;
    tilt.rotation.x = ptr.y * 0.2;
    bird.position.y = Math.sin(time * 1.1) * 0.06 * (1 - apart);
    bird.rotation.z = Math.sin(time * 0.7) * 0.02;

    for (const pc of pieces) {
      pc.mesh.position.copy(pc.rest).addScaledVector(pc.spread, apart);
      pc.mesh.rotation.set(pc.spin.x * apart, pc.spin.y * apart, pc.spin.z * apart);
    }

    renderer.render(scene, camera);
    if (first) { canvas.classList.add("ready"); first = false; }

    // Callouts: project each anchor piece to the screen, push the label outward.
    root.updateMatrixWorld();
    centre.setFromMatrixPosition(bird.matrixWorld).project(camera);
    const cx = (centre.x * 0.5 + 0.5) * W, cy = (-centre.y * 0.5 + 0.5) * H;
    const navH = document.querySelector(".nav").offsetHeight;
    const reach = phone ? W * 0.16 : Math.min(W * 0.09, 260);
    // Phones: sort the labels by where their piece is, so the lines do not cross.
    const screen = callouts.map((c) => { v.setFromMatrixPosition(c.piece.mesh.matrixWorld).project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; });
    const rank = screen.map((_, i) => i).sort((a, b) => screen[a][0] - screen[b][0]);
    callouts.forEach((c, i) => {
      const [ax, ay] = screen[i];
      const r = rank.indexOf(i), col = r < 3 ? 0 : 1, row = col ? r - 3 : r;
      let dx = ax - cx, dy = ay - cy; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const lx = ax + dx * reach, ly = ay + dy * reach * 0.8;
      const o = smoothstep(threshold[c.key], threshold[c.key] + 0.1, apart) * (1 - smoothstep(0.93, 1, p));
      const box = c.el.getBoundingClientRect();
      let bx, by, ex, ey;
      if (phone) {
        // Phones: labels sit in a two-column list under the bird, lines run up to the pieces.
        bx = 12 + col * (W / 2); by = H * 0.62 + row * (box.height + 10);
        ex = bx + box.width / 2; ey = by;
      } else {
        bx = dx < 0 ? lx - box.width : lx; by = ly - box.height / 2;
        bx = Math.min(Math.max(bx, 8), W - box.width - 8);
        by = Math.min(Math.max(by, navH + 8), H - box.height - 8);
        ex = dx < 0 ? bx + box.width : bx; ey = by + box.height / 2;
      }
      c.el.style.transform = `translate3d(${bx}px, ${by}px, 0)`;
      c.el.style.opacity = o;
      c.line.setAttribute("x1", ax); c.line.setAttribute("y1", ay);
      c.line.setAttribute("x2", ax + (ex - ax) * o); c.line.setAttribute("y2", ay + (ey - ay) * o);
      c.line.style.opacity = o; c.dot.style.opacity = o;
      c.dot.setAttribute("cx", ax); c.dot.setAttribute("cy", ay);
    });
  });
}
