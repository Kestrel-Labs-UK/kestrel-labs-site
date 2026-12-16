// Direction B: hover.
// The mark is cut into a few hundred thin glass shards. Each shard sits on a
// spring: the pointer pushes shards away and its speed blows them like wind,
// then they settle back, so the bird holds its place the way a kestrel hovers.
// Scrolling scatters the shards around the camera and gathers them again.

import * as THREE from "three";
import { PARTS } from "../shared/mark.js";
import { gsap, ScrollTrigger, startScroll, reducedMotion } from "../shared/motion.js";

startScroll();

if (!reducedMotion) {
  // Logo draws itself, the headline settles in: one entrance, under a second.
  gsap.set(".brand-mark g polygon", { strokeDasharray: 400, strokeDashoffset: 400 });
  gsap.timeline({ defaults: { ease: "power3.out" } })
    .to(".brand-mark g polygon", { strokeDashoffset: 0, duration: 1.4, stagger: 0.08 })
    .from(".hero-title", { autoAlpha: 0, y: 24, duration: 1 }, 0.1)
    .from(".hero-side", { autoAlpha: 0, duration: 1 }, 0.4);
  initShards();
}

function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function initShards() {
  const canvas = document.getElementById("shards");
  const css = getComputedStyle(document.documentElement);
  const token = (n) => new THREE.Color(css.getPropertyValue(n).trim());
  const phone = innerWidth < 760;
  const rand = rng(7);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

  // Environment: a dusk sky dome, so the glass reflects the same sky as the page.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyScene = new THREE.Scene();
  const night = token("--night"), dusk = token("--dusk"), haze = token("--haze"), ember = token("--ember"), frost = token("--frost");
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(10, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { top: { value: night }, mid: { value: dusk }, low: { value: haze }, sun: { value: ember } },
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `uniform vec3 top, mid, low, sun; varying vec3 vP;
        void main(){ float h = normalize(vP).y; vec3 c = h > 0. ? mix(mid, top, smoothstep(0., .8, h)) : mix(mid, low, smoothstep(0., .5, -h));
          c += sun * 1.6 * pow(max(0., 1. - length(normalize(vP) - vec3(.55, -.1, .8))), 6.); gl_FragColor = vec4(c, 1.); }`,
    }),
  );
  skyScene.add(dome);
  scene.environment = pmrem.fromScene(skyScene, 0).texture;
  const moon = new THREE.DirectionalLight(0xdfe6ff, 1.4); moon.position.set(-3, 5, 6);
  const rim = new THREE.DirectionalLight(ember, 2.2); rim.position.set(5, -2, -3);
  scene.add(moon, rim, new THREE.AmbientLight(0x6a78b0, 0.6));

  // ---------- cut the mark into shards ----------
  const S = 0.06, DEPTH = 0.09;
  const maxArea = phone ? 16 : 7;
  const tris = [];
  const cut = (a, b, c, role) => {
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    if (area <= maxArea) { tris.push({ pts: [a, b, c], role }); return; }
    const e = [[a, b, c], [b, c, a], [c, a, b]].map(([p, q, r]) => ({ p, q, r, len: Math.hypot(q[0] - p[0], q[1] - p[1]) })).sort((x, y) => y.len - x.len)[0];
    const t = 0.4 + rand() * 0.2;
    const m = [e.p[0] + (e.q[0] - e.p[0]) * t, e.p[1] + (e.q[1] - e.p[1]) * t];
    cut(e.p, m, e.r, role); cut(m, e.q, e.r, role);
  };
  for (const part of PARTS) for (let i = 1; i < part.pts.length - 1; i++) cut(part.pts[0], part.pts[i], part.pts[i + 1], part.role);

  const N = tris.length;
  const VPS = 24; // vertices per shard: 2 caps of 3, 3 sides of 6
  const local = new Float32Array(N * VPS * 3), localN = new Float32Array(N * VPS * 3);
  const pos = new Float32Array(N * VPS * 3), nor = new Float32Array(N * VPS * 3), col = new Float32Array(N * VPS * 3);
  const shard = [];
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpN = new THREE.Vector3();

  tris.forEach((t, i) => {
    const P = t.pts.map(([x, y]) => new THREE.Vector3((x - 50) * S, -(y - 46) * S, 0));
    const g = P[0].clone().add(P[1]).add(P[2]).divideScalar(3);
    let [a, b, c] = P.map((p) => p.clone().sub(g));
    if ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y) < 0) [b, c] = [c, b];
    const d = DEPTH * (0.6 + rand() * 0.8);
    const f = (v) => new THREE.Vector3(v.x, v.y, d / 2), k = (v) => new THREE.Vector3(v.x, v.y, -d / 2);
    const faces = [[f(a), f(b), f(c)], [k(a), k(c), k(b)]];
    for (const [p, q] of [[a, b], [b, c], [c, a]]) faces.push([f(p), k(p), k(q)], [f(p), k(q), f(q)]);
    let o = i * VPS * 3;
    const tint = t.role === "band" ? ember.clone().multiplyScalar(1.7) : frost.clone().lerp(haze, rand() * 0.3).multiplyScalar(1.05 + rand() * 0.25);
    for (const face of faces) {
      tmpN.crossVectors(tmpA.subVectors(face[1], face[0]), tmpB.subVectors(face[2], face[0])).normalize();
      for (const v of face) {
        local.set([v.x, v.y, v.z], o); localN.set([tmpN.x, tmpN.y, tmpN.z], o); col.set([tint.r, tint.g, tint.b], o); o += 3;
      }
    }
    // Scroll scatter: each shard flies outward on its own line and spins on its own axis.
    const dir = new THREE.Vector3(g.x + (rand() - 0.5) * 2, g.y + (rand() - 0.5) * 2, (rand() - 0.25) * 6).normalize();
    shard.push({
      home: g, role: t.role,
      off: new THREE.Vector3(), vel: new THREE.Vector3(),
      axis: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(), ang: 0, angV: 0,
      tilt: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(rand() - 0.5, rand() - 0.5, 0).normalize(), 0.12 + rand() * 0.22),
      scatter: dir.multiplyScalar(3 + rand() * 6), spin: (rand() - 0.5) * 9,
      flutter: t.role === "tip" || t.role === "wing2" ? 1 : t.role === "wing" ? 0.4 : 0,
    });
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.3, envMapIntensity: 1.5, transparent: true, opacity: 0.94 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const bird = new THREE.Group(); bird.add(mesh); scene.add(bird);

  // ---------- dust in the air ----------
  const DUST = phone ? 220 : 520;
  const dustPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) dustPos.set([(rand() - 0.5) * 26, (rand() - 0.5) * 15, -8 + rand() * 12], i * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3).setUsage(THREE.DynamicDrawUsage));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: frost, size: 0.035, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(dust);

  // ---------- layout ----------
  let W = 0, H = 0, viewW = 1, viewH = 1;
  const CAM_Z = 13;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    viewH = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); viewW = viewH * camera.aspect;
  }
  resize(); addEventListener("resize", resize);

  // ---------- pointer as wind ----------
  const ndc = new THREE.Vector2(9, 9), prevHit = new THREE.Vector3(), hit = new THREE.Vector3(), wind = new THREE.Vector3();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let pointerIn = false, hadHit = false;
  addEventListener("pointermove", (e) => { ndc.set((e.clientX / W) * 2 - 1, -(e.clientY / H) * 2 + 1); pointerIn = true; }, { passive: true });
  document.addEventListener("pointerleave", () => { pointerIn = false; hadHit = false; });

  // ---------- scroll ----------
  let progress = 0;
  ScrollTrigger.create({ trigger: ".stage", start: "top top", end: "bottom bottom", onUpdate: (s) => { progress = s.progress; } });
  let p = 0;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  const q = new THREE.Quaternion(), qs = new THREE.Quaternion(), v = new THREE.Vector3(), birdInv = new THREE.Matrix4();
  let last = performance.now() / 1000, first = true;

  gsap.ticker.add((time) => {
    const now = performance.now() / 1000;
    const dt = Math.min(1 / 30, Math.max(1 / 240, now - last)); last = now;
    p += (progress - p) * 0.1;

    const apart = smooth(0.12, 0.46, p) * (1 - smooth(0.62, 0.94, p));
    const fit = Math.min(1.1, (viewW * (phone ? 0.84 : 0.44)) / 6);
    bird.scale.setScalar(fit);
    bird.position.set(0, (phone ? viewH * 0.24 : viewH * 0.11) + Math.sin(time * 1.3) * 0.05, 0);
    bird.rotation.set(-0.18 + Math.sin(time * 0.6) * 0.03, smooth(0.1, 0.94, p) * Math.PI * 2, Math.sin(time * 0.9) * 0.025);
    camera.position.set(0, 0, CAM_Z - apart * 6);
    camera.lookAt(0, bird.position.y * (1 - apart), 0);
    bird.updateMatrixWorld();

    // Pointer hit on the bird's plane, in the bird's own coordinates.
    wind.set(0, 0, 0);
    let active = false;
    if (pointerIn && apart < 0.05) {
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        birdInv.copy(bird.matrixWorld).invert(); hit.applyMatrix4(birdInv);
        if (hadHit) wind.subVectors(hit, prevHit).divideScalar(dt).clampLength(0, 40);
        prevHit.copy(hit); hadHit = true; active = true;
      }
    }

    const R = 1.25, K = 38, C = 7.5;
    for (let i = 0; i < N; i++) {
      const s = shard[i];
      if (active) {
        v.copy(s.home).add(s.off).sub(hit); v.z = 0;
        const d = v.length();
        if (d < R) {
          const f = (1 - d / R);
          v.normalize().multiplyScalar(f * 9);
          s.vel.addScaledVector(v, dt * 10);
          s.vel.addScaledVector(wind, f * dt * 3.2);
          s.vel.z += f * dt * 22;
          s.angV += f * (wind.length() * 0.6 + 6) * dt * 10;
        }
      }
      s.vel.addScaledVector(s.off, -K * dt).multiplyScalar(1 - C * dt);
      s.off.addScaledVector(s.vel, dt);
      s.angV += (-K * s.ang) * dt; s.angV *= 1 - C * dt; s.ang += s.angV * dt;

      q.setFromAxisAngle(s.axis, s.ang + s.spin * apart).multiply(s.tilt);
      const flap = s.flutter * Math.sin(time * 19 + s.home.x * 3) * 0.018 * (1 - apart);
      const tx = s.home.x + s.off.x + s.scatter.x * apart;
      const ty = s.home.y + s.off.y + s.scatter.y * apart;
      const tz = s.home.z + s.off.z + s.scatter.z * apart + flap * Math.abs(s.home.x) * 3;
      let o = i * VPS * 3;
      for (let k = 0; k < VPS; k++, o += 3) {
        v.set(local[o], local[o + 1], local[o + 2]).applyQuaternion(q);
        pos[o] = v.x + tx; pos[o + 1] = v.y + ty; pos[o + 2] = v.z + tz;
        v.set(localN[o], localN[o + 1], localN[o + 2]).applyQuaternion(q);
        nor[o] = v.x; nor[o + 1] = v.y; nor[o + 2] = v.z;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;

    // Dust drifts on a slow breeze, and the pointer's wind pushes it too.
    const breeze = 0.35 + apart * 2;
    for (let i = 0; i < DUST; i++) {
      const o = i * 3;
      dustPos[o] += (breeze + wind.x * 0.004) * dt; dustPos[o + 1] += (Math.sin(time * 0.5 + i) * 0.08 + wind.y * 0.004) * dt;
      if (dustPos[o] > 13) dustPos[o] -= 26;
    }
    dustGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
    if (first) { canvas.classList.add("ready"); first = false; }
  });

  // Heading in the scatter scene fades in while the shards are furthest apart.
  gsap.fromTo(".scatter-inner > *", { autoAlpha: 0, y: 30 }, {
    autoAlpha: 1, y: 0, stagger: 0.1, ease: "none",
    scrollTrigger: { trigger: ".scatter", start: "top 40%", end: "top -20%", scrub: true },
  });
  gsap.to(".scatter-inner > *", {
    autoAlpha: 0, y: -30, ease: "none", immediateRender: false,
    scrollTrigger: { trigger: ".scatter", start: "60% 50%", end: "80% 50%", scrub: true },
  });
}
