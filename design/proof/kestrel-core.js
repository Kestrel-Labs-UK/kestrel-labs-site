// The one 3D piece. A kestrel of glass shards hangs in a dusk sky; the pointer
// blows the shards like wind and they spring back. Scrolling flies the shards
// into a flat panel showing the real one-prompt site, scrolls through it, then
// breaks it up and re-forms the kestrel. Further down the shards fuse into the
// mark's 13 solid facets, which separate in layers with a tool named on each.
//
// This module touches no page elements, so it runs either in a web worker on an
// OffscreenCanvas (normal case: the page's main thread stays free) or on the
// main thread (fallback). The page sends it scroll progress, the pointer and the
// frame time; it returns where the callout anchors are on screen.

import * as THREE from "three";
import { buildShards, prismPositions, PART_INFO, rng } from "./shards.js";
import { VERT_HEAD, VERT, FRAG } from "./shaders.js";

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const mixPose = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], t)]));

// Capture geometry: the window the panel shows, as a share of the capture's height.
const WINDOW = { desktop: (1280 * 9 / 16) / 2537, phone: (844 * 512 / 390) / 4096 };
export const CALLOUT_ANCHORS = ["head", "body-l", "wing-in-r", "wing-tip-r", "band-r"];

export async function createKestrel({ canvas, width, height, dpr, colours: hex, captures, lag = 0.1 }) {
  const colour = (h) => new THREE.Color(h);
  const colours = Object.fromEntries(Object.entries(hex).map(([k, v]) => [k, colour(v)]));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const CAM_Z = 13;
  camera.position.set(0, 0, CAM_Z);

  // ---------- the shards ----------
  // Lights: a cool moon from above left, the ember sun low behind on the right.
  const dir = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
  const uniforms = {
    uTime: { value: 0 }, uPanel: { value: 0 }, uStagger: { value: 0.6 }, uBurst: { value: 0.5 },
    uSolid: { value: 0 }, uApart: { value: 0 }, uPanelSize: { value: new THREE.Vector2(1, 1) },
    uCapture: { value: null }, uHasCapture: { value: 0 }, uScroll: { value: 0 }, uWindow: { value: 0.3 },
    uPaper: { value: colours.frost },
    uTop: { value: colours.night }, uMid: { value: colours.dusk }, uLow: { value: colours.haze }, uSun: { value: colours.ember },
    uMoonDir: { value: dir(-3, 5, 6) }, uMoonCol: { value: colours.frost.clone().multiplyScalar(1.4) },
    uRimDir: { value: dir(5, -2, -3) }, uRimCol: { value: colours.ember.clone().multiplyScalar(2.2) },
    uAmbient: { value: colours.haze.clone().multiplyScalar(0.6) },
  };
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT_HEAD + VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  mesh.frustumCulled = false;
  const bird = new THREE.Group(); bird.add(mesh); scene.add(bird);

  let phone = width < 760, built, offAttr, offs, shards, geo, captureFor = null;
  function build() {
    built = buildShards({ phone, colours });
    geo?.dispose();
    geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(prismPositions(), 3));
    for (const [name, [arr, size]] of Object.entries(built.attributes)) geo.setAttribute(name, new THREE.InstancedBufferAttribute(arr, size));
    offs = new Float32Array(built.N * 4);
    offAttr = new THREE.InstancedBufferAttribute(offs, 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aOff", offAttr);
    geo.instanceCount = built.N;
    mesh.geometry = geo;
    shards = Array.from({ length: built.N }, (_, i) => ({ hx: built.homes[i * 2], hy: built.homes[i * 2 + 1], ox: 0, oy: 0, oz: 0, vx: 0, vy: 0, vz: 0, ang: 0, angV: 0 }));
    const kind = phone ? "phone" : "desktop";
    uniforms.uWindow.value = WINDOW[kind];
    if (captureFor !== kind) loadCapture(kind);
  }
  // The before site's capture, decoded off the main thread. Works in a worker too.
  async function loadCapture(kind) {
    captureFor = kind; uniforms.uHasCapture.value = 0;
    try {
      const blob = await (await fetch(captures[kind])).blob();
      const bitmap = await createImageBitmap(blob, { imageOrientation: "none" });
      if (captureFor !== kind) return;
      const tex = new THREE.Texture(bitmap);
      tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.needsUpdate = true;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      uniforms.uCapture.value?.dispose();
      uniforms.uCapture.value = tex; uniforms.uHasCapture.value = 1;
    } catch { /* the panel shows plain frost until the capture arrives */ }
  }
  build();

  // ---------- dust in the air ----------
  const rand = rng(11);
  const DUST = phone ? 220 : 520;
  const dustPos = new Float32Array(DUST * 3), dustSeed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) { dustPos.set([(rand() - 0.5) * 26, (rand() - 0.5) * 15, -8 + rand() * 12], i * 3); dustSeed[i] = rand() * 100; }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(dustSeed, 1));
  const dustUniforms = { uTime: { value: 0 }, uDrift: { value: 0 }, uScale: { value: 1 }, uColor: { value: colours.frost } };
  const dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
    uniforms: dustUniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute float aSeed; uniform float uTime, uDrift, uScale;
      void main(){ vec3 p = position; p.x = mod(p.x + uDrift + 13., 26.) - 13.; p.y += sin(uTime * .5 + aSeed) * .16;
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = .035 * uScale / -mv.z; }`,
    fragmentShader: `uniform vec3 uColor; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(uColor, .55 * smoothstep(.5, .3, d)); }`,
  }));
  dust.frustumCulled = false;
  scene.add(dust);

  // ---------- layout ----------
  let W = 0, H = 0, viewW = 1, viewH = 1;
  const panelPose = { x: 0, y: 0 };
  function resize(w, h, ratio) {
    W = w; H = h;
    const nowPhone = W < 760;
    if (nowPhone !== phone) { phone = nowPhone; build(); }
    renderer.setPixelRatio(Math.min(ratio, phone ? 1.5 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    viewH = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); viewW = viewH * camera.aspect;
    dustUniforms.uScale.value = (H * renderer.getPixelRatio()) / 2;
    // The panel sits where the before site should be read: right of the text on
    // wide screens, above it on phones. Its shape is the capture's own window.
    const r = built.aspect;
    if (phone) {
      const ph = Math.min(viewH * 0.52, viewW * 0.66 * r), pw = ph / r;
      uniforms.uPanelSize.value.set(pw, ph);
      panelPose.x = 0; panelPose.y = viewH * 0.5 - viewH * 0.11 - ph / 2;
    } else {
      const pw = Math.min(viewW * 0.58, (viewH * 0.64) / r), ph = pw * r;
      uniforms.uPanelSize.value.set(pw, ph);
      panelPose.x = viewW * 0.5 - viewW * 0.024 - pw / 2; panelPose.y = viewH * 0.03;
    }
  }
  resize(width, height, dpr);

  const fit = () => Math.min(1.1, (viewW * (phone ? 0.84 : 0.44)) / 6);
  const poses = {
    hero: () => ({ x: 0, y: phone ? viewH * 0.24 : viewH * 0.11, s: fit(), rx: -0.18, ry: 0, rz: 0 }),
    panel: () => ({ x: panelPose.x, y: panelPose.y, s: 1, rx: 0, ry: 0, rz: 0 }),
    parts: () => phone
      ? { x: -viewW * 0.04, y: viewH * 0.02, s: fit() * 0.62, rx: -0.5, ry: 0.85, rz: 0.04 }
      : { x: viewW * 0.12, y: -viewH * 0.02, s: fit() * 0.8, rx: -0.5, ry: 0.85, rz: 0.04 },
  };

  // ---------- per frame ----------
  const sp = { before: 0, parts: 0 };
  const ndc = new THREE.Vector2(9, 9), prevHit = new THREE.Vector3(), hit = new THREE.Vector3(), wind = new THREE.Vector3();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), inv = new THREE.Matrix4();
  const v3 = new THREE.Vector3();
  let hadHit = false, awake = false, last = null;
  const toScreen = (v) => { v.project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };

  function frame({ time, before, parts, pointer }) {
    const dt = last === null ? 1 / 60 : Math.min(1 / 30, Math.max(1 / 240, time - last));
    last = time;
    sp.before += (before - sp.before) * lag;
    sp.parts += (parts - sp.parts) * lag;
    const b = sp.before, q = sp.parts;

    // Scene 1: fly into the panel, scroll the before site, break it, re-form the bird.
    const P = smooth(0.05, 0.37, b) * (1 - smooth(0.66, 0.93, b));
    uniforms.uPanel.value = P;
    uniforms.uBurst.value = b < 0.5 ? 0.45 : 1;
    uniforms.uScroll.value = smooth(0.44, 0.63, b) * (1 - uniforms.uWindow.value);
    // Scene 2: turn to three-quarter view, fuse into 13 facets, separate in layers.
    const move = smooth(0.02, 0.4, q), solid = smooth(0.15, 0.42, q), apart = smooth(0.42, 0.85, q);
    uniforms.uSolid.value = solid; uniforms.uApart.value = apart;
    uniforms.uTime.value = time;

    const pose = mixPose(mixPose(poses.hero(), poses.panel(), smooth(0, 1, P)), poses.parts(), move);
    const calm = (1 - P) * (1 - move);
    bird.position.set(pose.x, pose.y + Math.sin(time * 1.3) * 0.05 * calm, 0);
    bird.scale.setScalar(pose.s);
    bird.rotation.set(pose.rx + Math.sin(time * 0.6) * 0.03 * calm, pose.ry, pose.rz + Math.sin(time * 0.9) * 0.025 * calm);
    bird.updateMatrixWorld();

    // Wind: only while the glass bird is at rest in the hero.
    wind.set(0, 0, 0);
    let active = false;
    if (pointer?.in && calm > 0.98) {
      ndc.set(pointer.x, pointer.y);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        inv.copy(bird.matrixWorld).invert(); hit.applyMatrix4(inv);
        if (hadHit) wind.subVectors(hit, prevHit).divideScalar(dt).clampLength(0, 40);
        prevHit.copy(hit); hadHit = true; active = true;
      }
    } else hadHit = false;

    if (active || awake) {
      const R = 1.25, K = 38, C = 7.5, windLen = wind.length();
      let energy = 0;
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        if (active) {
          const px = s.hx + s.ox - hit.x, py = s.hy + s.oy - hit.y, d = Math.hypot(px, py);
          if (d < R) {
            const f = 1 - d / R, k = (f * 9 * dt * 10) / (d || 1);
            s.vx += px * k + wind.x * f * dt * 3.2; s.vy += py * k + wind.y * f * dt * 3.2; s.vz += f * dt * 22;
            s.angV += f * (windLen * 0.6 + 6) * dt * 10;
          }
        }
        const damp = 1 - C * dt;
        s.vx = (s.vx - s.ox * K * dt) * damp; s.vy = (s.vy - s.oy * K * dt) * damp; s.vz = (s.vz - s.oz * K * dt) * damp;
        s.ox += s.vx * dt; s.oy += s.vy * dt; s.oz += s.vz * dt;
        s.angV = (s.angV - K * s.ang * dt) * damp; s.ang += s.angV * dt;
        offs[i * 4] = s.ox; offs[i * 4 + 1] = s.oy; offs[i * 4 + 2] = s.oz; offs[i * 4 + 3] = s.ang;
        energy += Math.abs(s.ox) + Math.abs(s.oy) + Math.abs(s.oz) + Math.abs(s.ang) + Math.abs(s.vx) + Math.abs(s.angV);
      }
      offAttr.needsUpdate = true;
      awake = energy > 1e-3;
    }

    dustUniforms.uTime.value = time;
    dustUniforms.uDrift.value += (0.35 + P * 1.5 + wind.x * 0.004) * dt;
    renderer.render(scene, camera);

    // Where the callout anchors are, in CSS pixels, for the page to place its labels.
    if (apart <= 0.001) return { apart: 0, phone };
    const centre = toScreen(v3.set(0, 0, 0).applyMatrix4(bird.matrixWorld));
    const anchors = CALLOUT_ANCHORS.map((id) => {
      const { centre: pc, lift } = PART_INFO[id];
      return toScreen(v3.set(pc[0] + lift[0] * apart, pc[1] + lift[1] * apart, lift[2] * apart).applyMatrix4(bird.matrixWorld));
    });
    return { apart, phone, centre, anchors };
  }

  // Compile the shaders in parallel where the browser can, before the first frame.
  if (renderer.extensions.has("KHR_parallel_shader_compile")) await renderer.compileAsync(scene, camera);
  return { frame, resize };
}
