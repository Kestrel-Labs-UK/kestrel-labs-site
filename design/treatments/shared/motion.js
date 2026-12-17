// Stage 5b frame: the real About page's scroll motion on the treatment pages, so
// they move like the site. site.js (Lenis and ScrollTrigger) and page.js (the
// scrubbed rises) are the site's own files, served read-only from src/scripts/.
// The draw below is about.js's, repeated here because about.js also runs the page
// heading's entrance, and these pages have no page heading. These pages are only
// two screens long, so the draw ends as the write-up arrives rather than at the
// foot of the page; otherwise it would be finished almost at once.

import { gsap, reducedMotion } from "/site/scripts/site.js";
import { rises } from "/site/scripts/page.js";

rises();

if (!reducedMotion) {
  const lines = gsap.utils.toArray(".about-mark .mark-lines polygon");
  for (const l of lines) { const len = l.getTotalLength(); gsap.set(l, { strokeDasharray: len, strokeDashoffset: len }); }
  const draw = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: ".about", start: "top 60%", endTrigger: ".screen-writeup", end: "clamp(top 30%)", scrub: true },
  });
  draw.to(lines, { strokeDashoffset: 0, stagger: 0.5, duration: 1 })
    .from(".about-mark .mark-band", { autoAlpha: 0, duration: 0.5 });
}
