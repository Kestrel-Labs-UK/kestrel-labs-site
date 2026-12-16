// Stage 3b rough version of Home. This file is small on purpose: it starts
// smooth scrolling and the one page-load sequence, and the text crossfades
// in the scroll scenes. The 3D piece (kestrel.js, with Three.js) loads as a
// separate chunk once the page is idle, so the headline paints at once. Its
// drawing runs in a web worker (kestrel-worker.js), off this thread.

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const css = getComputedStyle(document.documentElement);
const seconds = (name) => parseFloat(css.getPropertyValue(name));

if (!reducedMotion) {
  const lenis = new Lenis({ lerp: 0.1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // The one orchestrated entrance: the logo outline draws itself, the headline settles.
  gsap.set(".brand-mark .mark-lines polygon", { strokeDasharray: 400, strokeDashoffset: 400 });
  gsap.timeline({ defaults: { ease: "power3.out" } })
    .to(".brand-mark .mark-lines polygon", { strokeDashoffset: 0, duration: seconds("--dur-draw"), stagger: 0.08 })
    .from(".brand-mark .mark-band", { autoAlpha: 0, duration: seconds("--dur-base") }, 0.9)
    .from(".hero-title", { autoAlpha: 0, y: 24, duration: seconds("--dur-entrance") }, 0.1)
    .from(".hero-side", { autoAlpha: 0, duration: seconds("--dur-entrance") }, 0.4);

  // Scene 1 text: beat 1 while the before site is on screen, beat 2 while it re-forms.
  const scrub = (target, vars, trigger, start, end) =>
    gsap.fromTo(target, vars.from, { ...vars.to, ease: "none", immediateRender: vars.immediate ?? true, scrollTrigger: { trigger, start, end, scrub: true } });
  scrub(".beat-1", { from: { autoAlpha: 0, y: 30 }, to: { autoAlpha: 1, y: 0 } }, ".before", "top 10%", "top -25%");
  scrub(".beat-1", { from: { autoAlpha: 1, y: 0 }, to: { autoAlpha: 0, y: -30 }, immediate: false }, ".before", "top -90%", "top -105%");
  scrub(".beat-2", { from: { autoAlpha: 0, y: 30 }, to: { autoAlpha: 1, y: 0 } }, ".before", "top -105%", "top -125%");
  scrub(".beat-2", { from: { autoAlpha: 1, y: 0 }, to: { autoAlpha: 0, y: -30 }, immediate: false }, ".before", "top -185%", "top -200%");
  scrub(".parts-copy", { from: { autoAlpha: 0, y: 30 }, to: { autoAlpha: 1, y: 0 } }, ".parts", "top 20%", "top 0%");
  scrub(".parts-copy", { from: { autoAlpha: 1, y: 0 }, to: { autoAlpha: 0, y: -30 }, immediate: false }, ".parts", "bottom 120%", "bottom 100%");

  // Load the 3D piece once the entrance has started painting, when the page is idle.
  const start = () => import("./kestrel.js").then((m) => m.start({ ScrollTrigger, gsap }));
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300));
  requestAnimationFrame(() => requestAnimationFrame(idle));
}
