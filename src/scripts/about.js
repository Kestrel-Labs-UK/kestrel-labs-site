// About: the entrance, scrubbed rises, and the large outline mark drawing itself
// line by line as the page scrolls, its ember band arriving last. With reduced
// motion the mark is simply there, fully drawn.

import { gsap, reducedMotion } from "./site.js";
import { entrance, rises } from "./page.js";

entrance();
rises();

if (!reducedMotion) {
  const lines = gsap.utils.toArray(".about-mark .mark-lines polygon");
  // Each outline's own length, so every line draws at the same pace.
  for (const l of lines) { const len = l.getTotalLength(); gsap.set(l, { strokeDasharray: len, strokeDashoffset: len }); }
  const draw = gsap.timeline({
    defaults: { ease: "none" },
    // Starting before the top of the page means some of the outline is already drawn on arrival.
    scrollTrigger: { trigger: ".about", start: "top 60%", end: "clamp(bottom bottom)", scrub: true },
  });
  draw.to(lines, { strokeDashoffset: 0, stagger: 0.5, duration: 1 })
    .from(".about-mark .mark-band", { autoAlpha: 0, duration: 0.5 });
}
