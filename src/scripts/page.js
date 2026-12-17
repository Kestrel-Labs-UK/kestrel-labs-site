// About and Projects: the same one entrance as Home (the logo outline draws
// itself, the heading settles), and scrubbed rises for anything marked
// data-rise. With reduced motion none of this runs: CSS lays the page out still.

import { gsap, reducedMotion, seconds } from "./site.js";

export function entrance() {
  if (reducedMotion) return;
  gsap.set(".brand-mark .mark-lines polygon", { strokeDasharray: 400, strokeDashoffset: 400 });
  gsap.timeline({ defaults: { ease: "power3.out" } })
    .to(".brand-mark .mark-lines polygon", { strokeDashoffset: 0, duration: seconds("--dur-draw"), stagger: 0.08 })
    .from(".brand-mark .mark-band", { autoAlpha: 0, duration: seconds("--dur-base") }, 0.9)
    .from(".page-head > *", { autoAlpha: 0, y: 24, duration: seconds("--dur-entrance"), stagger: 0.08 }, 0.1);
}

/** Scene text is scrubbed: it rises 30 px and fades in with the scroll, no easing of its own.
 *  Opacity only, never visibility: text that has not risen yet stays in the
 *  accessibility tree and its links stay focusable (stage 5c, item 5). */
export function rises(selector = "[data-rise]") {
  if (reducedMotion) return;
  for (const el of document.querySelectorAll(selector)) {
    gsap.fromTo(el, { opacity: 0, y: 30 }, {
      opacity: 1, y: 0, ease: "none",
      // The end is clamped to the page's scroll range, so something near the foot of the
      // page still finishes rising at the bottom, and something already on screen at
      // load is already risen. The start is not clamped, or both ends would meet at 0.
      scrollTrigger: { trigger: el, start: "top 98%", end: "clamp(top 75%)", scrub: true },
    });
  }
}
