// Shared scroll setup for the directions: Lenis smooth scrolling driven by
// GSAP's ticker, so ScrollTrigger and Lenis read the same scroll position.

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function startScroll() {
  if (reducedMotion) return null;
  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

// Pointer position in -1..1 across the window, eased toward the real pointer.
export function pointer({ ease = 0.08 } = {}) {
  const target = { x: 0, y: 0 };
  const p = { x: 0, y: 0, px: -9999, py: -9999, active: false };
  window.addEventListener("pointermove", (e) => {
    target.x = (e.clientX / innerWidth) * 2 - 1;
    target.y = (e.clientY / innerHeight) * 2 - 1;
    p.px = e.clientX; p.py = e.clientY; p.active = true;
  }, { passive: true });
  document.addEventListener("pointerleave", () => { p.active = false; target.x = 0; target.y = 0; });
  gsap.ticker.add(() => {
    p.x += (target.x - p.x) * ease;
    p.y += (target.y - p.y) * ease;
  });
  return p;
}

export { gsap, ScrollTrigger };
