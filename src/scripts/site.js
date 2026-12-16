// Every page: Lenis smooth scrolling driving GSAP ScrollTrigger (DESIGN.md, Motion).
// With reduced motion there is no smooth scrolling. Page scripts import gsap and
// ScrollTrigger from here so the plugin is registered once.

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Reads a duration token, such as --dur-base, in seconds. */
export const seconds = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));

export let lenis = null;
if (!reducedMotion) {
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

export { gsap, ScrollTrigger };
