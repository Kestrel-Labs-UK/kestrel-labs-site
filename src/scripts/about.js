// About: the entrance, scrubbed rises, and "How I work" (stage 5c, items 3 and 7).
// The piece holds the screen while the three steps arrive one by one. With each
// step, its part of the kestrel outline draws and then its facets fill in with
// their solid shades: step one the head and body, step two the wings, step three
// the tail and its ember band. By the third step the outline is the solid kestrel.
// On phones the steps take turns in one place. With reduced motion none of this
// runs: the steps are laid out still and the kestrel is solid.

import { gsap, reducedMotion } from "./site.js";
import { entrance, rises } from "./page.js";

entrance();
rises();

const how = document.querySelector(".how");
if (how && !reducedMotion) {
  const phone = matchMedia("(max-width: 760px)").matches;
  const mark = how.querySelector(".how-mark");
  const lines = [...mark.querySelectorAll(".mark-lines polygon")];
  const facet = (ids) => ids.map((id) => mark.querySelector(`.facet[data-part="${id}"]`));
  // Outline shapes are, in order: head, body, left wing, right wing, tail.
  const groups = [
    { lines: [lines[0], lines[1]], facets: facet(["head", "body-l", "body-r"]) },
    { lines: [lines[2], lines[3]], facets: facet(["wing-in-l", "wing-in-r", "wing-mid-l", "wing-mid-r", "wing-tip-l", "wing-tip-r"]) },
    { lines: [lines[4]], facets: facet(["tail-l", "tail-r", "band-l", "band-r"]), band: mark.querySelector(".mark-band") },
  ];
  const steps = [...how.querySelectorAll(".step")];

  // Each outline's own length, so every line draws at the same pace.
  for (const l of lines) { const len = l.getTotalLength(); gsap.set(l, { strokeDasharray: len, strokeDashoffset: len }); }
  gsap.set(groups.flatMap((g) => g.facets), { opacity: 0, scale: 0.82, transformOrigin: "50% 50%" });
  gsap.set(groups[2].band, { opacity: 0 });
  gsap.set(steps, { opacity: 0, y: 40 });

  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: how, start: "top top", end: "bottom bottom", scrub: true },
  });
  // The heading and the first part of the outline are already on their way as the piece arrives.
  groups.forEach((g, i) => {
    const at = i * 3;
    const step = steps[i];
    // Phones: the steps share one place, so the step before has left before this one arrives.
    if (phone && i > 0) tl.to(steps[i - 1], { opacity: 0, y: -30, duration: 0.5 }, at - 0.7);
    tl.to(step, { opacity: 1, y: 0, duration: 0.9 }, at)
      .to(g.lines, { strokeDashoffset: 0, duration: 1.1, stagger: 0.15 }, at + 0.1)
      .to(g.facets, { opacity: 1, scale: 1, duration: 0.8, stagger: 0.12, ease: "power2.out" }, at + 1.1);
    if (g.band) tl.to(g.band, { opacity: 1, duration: 0.4 }, at + 1.3);
  });
  tl.to({}, { duration: 0.8 }); // hold the solid kestrel before the piece scrolls away
}
