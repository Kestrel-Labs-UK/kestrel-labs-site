// The page's side of the 3D piece: scroll progress, the pointer, the canvas
// size and the callout labels. The drawing itself (kestrel-core.js) runs in a
// web worker where the browser supports OffscreenCanvas, else on this thread.

import beforeDesktop from "../../assets/captures/before-desktop.webp?url";
import beforePhone from "../../assets/captures/before-phone.webp?url";

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export async function start({ ScrollTrigger, gsap }) {
  const canvas = document.getElementById("kestrel");
  const css = getComputedStyle(document.documentElement);
  const token = (n) => css.getPropertyValue(n).trim();
  const init = {
    width: innerWidth, height: innerHeight, dpr: devicePixelRatio,
    colours: { night: token("--color-night"), dusk: token("--color-dusk"), haze: token("--color-haze"), frost: token("--color-frost"), frostDim: token("--color-frost-dim"), ember: token("--color-ember") },
    captures: { desktop: new URL(beforeDesktop, location.href).href, phone: new URL(beforePhone, location.href).href },
    lag: parseFloat(token("--scroll-lag")) || 0.1,
  };

  // ---------- the drawing: a worker if possible ----------
  let send, onResult, started = false;
  // Once the bird is drawn: fade the canvas in and add the pointer hint. The hint is
  // added here, not written in the page, so it never shows when there is no bird.
  const ready = () => {
    canvas.classList.add("ready");
    const hint = document.getElementById("hint-template");
    if (hint) { document.querySelector(".hint-ghost")?.remove(); hint.replaceWith(hint.content.cloneNode(true)); }
  };
  const failed = () => { document.documentElement.classList.add("no-webgl"); document.querySelector(".hint-ghost")?.remove(); };
  // ?main-thread forces the fallback, to test it.
  const useWorker = "transferControlToOffscreen" in canvas && !new URLSearchParams(location.search).has("main-thread");
  if (useWorker) {
    const worker = new Worker(new URL("./kestrel-worker.js", import.meta.url), { type: "module" });
    // If the worker itself cannot load, show the still mark instead of an empty sky.
    worker.onerror = failed;
    const offscreen = canvas.transferControlToOffscreen();
    worker.postMessage({ type: "init", canvas: offscreen, ...init }, [offscreen]);
    let inFlight = false, queued = null;
    worker.onmessage = ({ data }) => {
      if (data.type === "ready") { started = true; ready(); }
      else if (data.type === "failed") failed();
      else if (data.type === "frame") {
        inFlight = false;
        onResult(data.result);
        if (queued) { const f = queued; queued = null; send.frame(f); }
      }
    };
    send = {
      frame: (f) => { if (inFlight) { queued = f; return; } inFlight = true; worker.postMessage({ type: "frame", ...f }); },
      resize: (s) => worker.postMessage({ type: "resize", ...s }),
    };
  } else {
    try {
      const { createKestrel } = await import("./kestrel-core.js");
      const k = await createKestrel({ canvas, ...init });
      send = { frame: (f) => onResult(k.frame(f)), resize: (s) => k.resize(s.width, s.height, s.dpr) };
      started = true; ready();
    } catch { failed(); return; }
  }

  addEventListener("resize", () => send.resize({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio }));

  // ---------- inputs ----------
  const raw = { before: 0, parts: 0 };
  ScrollTrigger.create({ trigger: ".before", start: "top bottom", end: "bottom bottom", onUpdate: (s) => { raw.before = s.progress; } });
  ScrollTrigger.create({ trigger: ".parts", start: "top bottom", end: "bottom bottom", onUpdate: (s) => { raw.parts = s.progress; } });
  let visible = true;
  ScrollTrigger.create({ trigger: ".stage", start: "top bottom", end: "bottom top", onToggle: (s) => { visible = s.isActive; } });
  const pointer = { x: 9, y: 9, in: false };
  addEventListener("pointermove", (e) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = -(e.clientY / innerHeight) * 2 + 1; pointer.in = true; }, { passive: true });
  document.addEventListener("pointerleave", () => { pointer.in = false; });

  // ---------- callouts: labels in HTML, placed beside the pieces they name ----------
  const anchorOf = { head: 0, body: 1, wing: 2, tip: 3, band: 4 };
  const threshold = { head: 0.15, body: 0.3, wing: 0.45, tip: 0.6, band: 0.75 };
  const linesSvg = document.querySelector(".callout-lines");
  const layer = document.querySelector(".parts-inner");
  const nav = document.querySelector(".nav");
  const callouts = [...document.querySelectorAll(".callout")].map((el) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("r", "4");
    linesSvg.append(line, dot);
    return { el, key: el.dataset.part, line, dot, shown: -1 };
  });

  onResult = (r) => {
    if (!r || r.apart <= 0) {
      for (const c of callouts) if (c.shown !== 0) { c.el.style.opacity = 0; c.line.style.opacity = 0; c.dot.style.opacity = 0; c.shown = 0; }
      return;
    }
    const W = innerWidth, H = innerHeight;
    const layerBox = layer.getBoundingClientRect();
    const navH = nav.offsetHeight;
    const [cx, cy] = r.centre;
    const reach = r.phone ? W * 0.16 : Math.min(W * 0.09, 260);
    const screen = callouts.map((c) => r.anchors[anchorOf[c.key]]);
    const rank = screen.map((_, i) => i).sort((a, b) => screen[a][0] - screen[b][0]);
    const boxes = callouts.map((c) => [c.el.offsetWidth, c.el.offsetHeight]);
    callouts.forEach((c, i) => {
      const [ax, ay] = screen[i];
      const [bw, bh] = boxes[i];
      const rk = rank.indexOf(i), col = rk < 3 ? 0 : 1, row = col ? rk - 3 : rk;
      let dx = ax - cx, dy = ay - cy; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const o = smooth(threshold[c.key], threshold[c.key] + 0.12, r.apart);
      let bx, by, ex, ey;
      if (r.phone) {
        // Phones: the labels sit in two columns under the bird; lines run up to the pieces.
        bx = 12 + col * (W / 2); by = H * 0.7 + row * (bh + 8);
        ex = bx + bw / 2; ey = by;
      } else {
        const lx = ax + dx * reach, ly = ay + dy * reach * 0.8;
        bx = dx < 0 ? lx - bw : lx; by = ly - bh / 2;
        bx = Math.min(Math.max(bx, 8), W - bw - 8);
        by = Math.min(Math.max(by, navH + 8), H - bh - 8);
        ex = dx < 0 ? bx + bw : bx; ey = by + bh / 2;
      }
      c.el.style.transform = `translate3d(${bx - layerBox.left}px, ${by - layerBox.top}px, 0)`;
      c.el.style.opacity = o; c.shown = o;
      c.line.setAttribute("x1", ax); c.line.setAttribute("y1", ay);
      c.line.setAttribute("x2", ax + (ex - ax) * o); c.line.setAttribute("y2", ay + (ey - ay) * o);
      c.line.style.opacity = o * 0.8; c.dot.style.opacity = o;
      c.dot.setAttribute("cx", ax); c.dot.setAttribute("cy", ay);
    });
  };

  // ---------- each frame: send the inputs, with GSAP's clock ----------
  gsap.ticker.add((time) => {
    if (!started || !visible) return;
    send.frame({ time, before: raw.before, parts: raw.parts, pointer: { ...pointer } });
  });
}
