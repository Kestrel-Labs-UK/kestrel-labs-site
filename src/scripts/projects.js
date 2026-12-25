// A project's page: the entrance, the project window (recordings, tilted until
// they scroll into place), the write-up's contents and reading
// line, and scrubbed rises. With reduced motion nothing moves on its own: the
// recordings wait for the Play button.

import { gsap, ScrollTrigger, reducedMotion } from "./site.js";
import { entrance, rises } from "./page.js";
import { films } from "./films.js";

entrance();
rises();

// ---------- the window: the panes turn to face the visitor as it scrolls in ----------

if (!reducedMotion) {
  const phone = matchMedia("(max-width: 760px)").matches;
  const turn = phone ? 10 : 16;
  const scrub = { trigger: ".window", start: "clamp(top 95%)", end: "clamp(center 60%)", scrub: true };
  // The outer screens turn towards the middle, and one between them comes closer. One on its own tips up.
  const panes = [...document.querySelectorAll(".pane")];
  panes.forEach((pane, i) => {
    const side = panes.length === 1 || (i > 0 && i < panes.length - 1) ? 0 : i === 0 ? 1 : -1;
    gsap.fromTo(pane, { rotateX: panes.length === 1 ? turn * 0.6 : 0, rotateY: side * turn, xPercent: side * -3, scale: 0.94 },
      { rotateX: 0, rotateY: 0, xPercent: 0, scale: 1, ease: "none", scrollTrigger: { ...scrub } });
  });
}

// ---------- the window: the recordings ----------

films([{ el: document.querySelector(".window"), videos: [...document.querySelectorAll(".pane video")] }]);

// ---------- the write-up: the panel shows the current stage's image ----------
// Desktop only (the panel is hidden below 1101 px, where the images sit in the text).
// With motion, a change breaks the old image into shards (shatter.js, loaded only
// here); with reduced motion the image is simply swapped.

const panelEl = document.querySelector(".panel");
const panelFor = panelEl ? JSON.parse(panelEl.dataset.panel) : {};
const panelImages = panelEl ? JSON.parse(panelEl.dataset.images) : [];
const desktop = matchMedia("(min-width: 1101px)");
let panelShow = null;      // set once the panel is ready
let wantedPanel = -1;      // -1: the kestrel
function showStill(i) {
  const img = panelEl.querySelector(".panel-img"), mark = panelEl.querySelector(".panel-mark");
  if (i >= 0) img.src = panelImages[i].src;
  img.hidden = i < 0; mark.hidden = i >= 0;
}
function setCaption(i, slug) {
  const caption = panelEl.querySelector(".panel-caption");
  caption.textContent = i >= 0 ? panelImages[i].caption : (tocLinks.get(slug)?.textContent.replace(/^\d+/, "") ?? "");
}
async function readyPanel() {
  if (panelShow || !panelEl || !desktop.matches) return;
  if (reducedMotion) { panelShow = showStill; return panelShow(wantedPanel); }
  panelShow = () => {};   // while the module loads
  const { createShatter } = await import("./shatter.js");
  const css = getComputedStyle(document.documentElement);
  const colours = Object.fromEntries(["frost", "frost-dim", "haze", "ember"].map((n) => [n, css.getPropertyValue(`--color-${n}`).trim()]));
  const screen = panelEl.querySelector(".panel-screen");
  const shatter = createShatter(screen, { images: panelImages.map((p) => p.src), colours, duration: parseFloat(css.getPropertyValue("--dur-shatter")) || 1.1 });
  screen.classList.add("is-drawn");
  panelShow = (i) => shatter.show(i);
  panelShow(wantedPanel);
}
if (panelEl) {
  // Ready the panel once the write-up is near, so its images load only for readers who get there.
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); readyPanel(); } }, { rootMargin: "100% 0px" })
    .observe(document.querySelector(".writeup"));
  desktop.addEventListener("change", readyPanel);
}

// ---------- the write-up: contents follow the reading, and a line fills ----------

const tocLinks = new Map([...document.querySelectorAll("[data-toc]")].map((a) => [a.dataset.toc, a]));
const current = (slug) => {
  for (const [s, a] of tocLinks) a.classList.toggle("is-current", s === slug);
  if (!panelEl || !(slug in panelFor)) return;
  wantedPanel = panelFor[slug];
  setCaption(wantedPanel, slug);
  panelShow?.(wantedPanel);
};
document.querySelectorAll(".writeup .prose h2[id]").forEach((h, i, all) => {
  ScrollTrigger.create({
    trigger: h, start: "top 40%",
    endTrigger: all[i + 1] ?? ".writeup", end: all[i + 1] ? "top 40%" : "bottom 40%",
    onToggle: (self) => { if (self.isActive) current(h.id); },
  });
});
if (!reducedMotion) {
  gsap.fromTo(".toc-progress", { scaleY: 0 }, {
    scaleY: 1, ease: "none",
    scrollTrigger: { trigger: ".writeup .prose", start: "top 40%", end: "bottom 60%", scrub: true },
  });
}
