// Direction C: field marks.
// The artwork is one fragment shader: wind drawn as an ordered-dither print.
// The pointer stirs a gust into it; the air parts around the kestrel. The
// flat black kestrel follows the pointer and hovers like the real bird:
// wings beating fast, head and body held still. Click it to watch it stoop.
// Scrolling opens the art window to full bleed, the print turns over to
// white, and the bird drops out of frame.

import * as THREE from "three";
import { gsap, ScrollTrigger, startScroll, reducedMotion } from "../shared/motion.js";

startScroll();

const css = getComputedStyle(document.documentElement);
const token = (n) => new THREE.Color(css.getPropertyValue(n).trim());

// ---------- the bird ----------
const kestrel = document.querySelector(".kestrel");
const birdSvg = kestrel.querySelector("svg");

function flutter(scope, speed = 0.06) {
  return [
    gsap.to(`${scope} .wing-l`, { scaleX: 0.8, svgOrigin: "45 32", duration: speed, yoyo: true, repeat: -1, ease: "sine.inOut" }),
    gsap.to(`${scope} .wing-r`, { scaleX: 0.8, svgOrigin: "55 32", duration: speed, yoyo: true, repeat: -1, ease: "sine.inOut" }),
  ];
}

if (!reducedMotion) {
  flutter(".kestrel");
  const brandFlutter = flutter(".brand-mark", 0.05);
  brandFlutter.forEach((t) => t.pause(0));
  const brand = document.querySelector(".brand");
  brand.addEventListener("pointerenter", () => brandFlutter.forEach((t) => t.play()));
  brand.addEventListener("pointerleave", () => brandFlutter.forEach((t) => { t.pause(); gsap.to(t.targets(), { scaleX: 1, duration: 0.2 }); }));

  // Entrance: the headline drops in like type set by hand, letter by letter.
  const title = document.querySelector(".hero-title");
  title.setAttribute("aria-label", "From one prompt to this.");
  // Letters are wrapped per word, so lines still break only between words.
  // (Split on plain spaces: "to this." is joined by a non-breaking space and stays together.)
  title.innerHTML = title.textContent.split(" ")
    .map((w) => `<span class="word">${[...w].map((ch) => `<span class="ch">${ch}</span>`).join("")}</span>`).join(" ");
  const letters = title.querySelectorAll(".ch");
  gsap.set(".hero-title .word", { display: "inline-block", whiteSpace: "nowrap" });
  gsap.set(letters, { display: "inline-block" });
  gsap.from(letters, { yPercent: -60, rotation: () => gsap.utils.random(-14, 14), autoAlpha: 0, duration: 0.55, ease: "back.out(2.2)", stagger: 0.025 });
  gsap.from(kestrel, { scale: 0, duration: 0.8, ease: "back.out(1.8)", delay: 0.2 });
}

if (!reducedMotion) initArt();
else positionStaticBird();

function positionStaticBird() {
  kestrel.style.left = "50%"; kestrel.style.top = "40%";
}

function initArt() {
  const canvas = document.getElementById("wind");
  const art = document.querySelector(".art");
  const slot = document.querySelector(".art-slot");
  const phone = innerWidth < 760;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(1); // the print is made of big dots; device pixels are not needed
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uRes: { value: new THREE.Vector2() }, uTime: { value: 0 }, uPx: { value: phone ? 3 : 4 },
    uMouse: { value: new THREE.Vector2(-9999, -9999) }, uGust: { value: 0 },
    uBird: { value: new THREE.Vector2() }, uZoom: { value: 1 }, uInvert: { value: 0 },
    cA: { value: token("--cobalt") }, cB: { value: token("--sky") }, cC: { value: token("--paper") },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec2 uRes, uMouse, uBird; uniform float uTime, uGust, uPx, uZoom, uInvert; uniform vec3 cA, cB, cC;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
      float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return v; }
      float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
      float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
      float bayer8(vec2 a){ return bayer4(.5 * a) * .25 + bayer2(a); }
      void main(){
        vec2 cell = floor(gl_FragCoord.xy / uPx);
        vec2 frag = (cell + .5) * uPx;
        float s = min(uRes.x, uRes.y);
        vec2 p = (frag - .5 * uRes) / s / uZoom;
        vec2 d = p - (uMouse - .5 * uRes) / s / uZoom;
        float g = exp(-dot(d, d) * 16.) * uGust;
        p += vec2(-d.y, d.x) * g * 1.4;                       // gust: a swirl around the pointer
        vec2 b = p - (uBird - .5 * uRes) / s / uZoom;
        p += normalize(b + 1e-5) * exp(-dot(b, b) * 24.) * .06; // the air parts around the bird
        float t = uTime;
        vec2 q = vec2(fbm(p * 1.3 + vec2(-t * .12, 0.)), fbm(p * 1.3 + vec2(4.1, 2.3) - t * .07));
        float v = fbm(vec2(p.x * 1.1 - t * .28, p.y * 3.4) + q * 1.7); // long streaks, blowing left to right
        v = smoothstep(.3, .82, v) + g * .3;
        float on = step(bayer8(cell), v);
        vec3 bg = mix(cA, cC, uInvert), fg = mix(cB, cA, uInvert);
        gl_FragColor = vec4(mix(bg, fg, on), 1.);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  let W = 0, H = 0, slotRect = null;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    uniforms.uRes.value.set(W, H);
    const y = scrollY;
    const r = slot.getBoundingClientRect();
    slotRect = { left: r.left, top: r.top + y, right: r.right, bottom: r.bottom + y };
  }
  resize(); addEventListener("resize", resize);

  // ---------- scroll: open the window, turn the print over, drop the bird ----------
  let P = 0;
  ScrollTrigger.create({ trigger: ".stage", start: "top top", end: "bottom bottom", onUpdate: (s) => { P = s.progress; } });
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- pointer ----------
  const ptr = { x: 0, y: 0, vx: 0, has: false };
  let gust = 0, lastX = 0, lastY = 0;
  addEventListener("pointermove", (e) => {
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    gust = Math.min(1.2, gust + Math.hypot(dx, dy) * 0.004);
    lastX = e.clientX; lastY = e.clientY;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.has = true;
  }, { passive: true });

  // Bird follows a target with lag; the head never turns, only a slight bank.
  const bird = { x: W / 2, y: H * 0.4, r: 0 };
  let stooping = false;
  kestrel.addEventListener("click", () => {
    if (stooping) return;
    stooping = true;
    gsap.timeline({ onComplete: () => { stooping = false; } })
      .to(".kestrel .wing-l, .kestrel .wing-r", { scaleY: 0.55, duration: 0.15, ease: "power2.in" }, 0)
      .to(birdSvg, { y: H * 0.45, scale: 1.25, duration: 0.42, ease: "power3.in" }, 0.05)
      .to(birdSvg, { y: 0, scale: 1, duration: 1.0, ease: "power3.out" }, 0.62)
      .to(".kestrel .wing-l, .kestrel .wing-r", { scaleY: 1, duration: 0.3, ease: "back.out(3)" }, 0.75);
  });

  gsap.ticker.add((time) => {
    const sy = scrollY;
    const open = smooth(0, 0.42, P);

    // Art window: from the slot under the nav to the full screen.
    if (slotRect) {
      const top = slotRect.top - sy, bottom = slotRect.bottom - sy;
      const t = Math.max(0, top) * (1 - open), b = Math.max(0, H - bottom) * (1 - open), x = slotRect.left * (1 - open);
      art.style.setProperty("--clip-t", `${t}px`);
      art.style.setProperty("--clip-b", `${Math.max(0, b)}px`);
      art.style.setProperty("--clip-x", `${x}px`);
    }
    const winTop = slotRect ? Math.max(0, slotRect.top - sy) * (1 - open) : 0;
    const winBottom = slotRect ? H - Math.max(0, H - (slotRect.bottom - sy)) * (1 - open) : H;

    // Bird target: the pointer when it is inside the window, otherwise a slow figure of eight.
    const cx = W / 2, cy = (winTop + winBottom) / 2;
    let tx = cx + Math.sin(time * 0.5) * W * 0.12, ty = cy + Math.sin(time * 1.0) * (winBottom - winTop) * 0.08;
    if (ptr.has && !phone && ptr.y > winTop && ptr.y < winBottom) { tx = ptr.x; ty = ptr.y + 40; }
    const dive = smooth(0.74, 1, P);
    const prevX = bird.x;
    bird.x += (tx - bird.x) * 0.045;
    bird.y += (ty - bird.y) * 0.045;
    bird.r += (((bird.x - prevX) * 0.5) - bird.r) * 0.1;
    const hoverBob = Math.sin(time * 9) * 1.5;
    kestrel.style.transform = `translate3d(${bird.x}px, ${bird.y + hoverBob + dive * H * 0.9}px, 0) rotate(${Math.max(-8, Math.min(8, bird.r)) + dive * 0}deg) scale(${1 + dive * 0.6})`;
    kestrel.classList.toggle("diving", dive > 0.01);

    gust *= 0.94;
    uniforms.uTime.value = time;
    uniforms.uGust.value = gust;
    uniforms.uMouse.value.set(ptr.x, H - ptr.y);
    uniforms.uBird.value.set(bird.x, H - bird.y);
    uniforms.uZoom.value = 1 + smooth(0.15, 1, P) * 1.1;
    uniforms.uInvert.value = smooth(0.5, 0.8, P);
    renderer.render(scene, camera);
  });

  // The bird folds its wings as it drops.
  gsap.to(".kestrel .wing-l, .kestrel .wing-r", {
    scaleY: 0.4, ease: "none",
    scrollTrigger: { trigger: ".stage", start: "74% bottom", end: "88% bottom", scrub: true },
  });
}
