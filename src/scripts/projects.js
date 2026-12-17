// Projects: the entrance, the project window (two recordings, tilted towards
// each other until they scroll into place), the write-up's contents and reading
// line, and scrubbed rises. With reduced motion nothing moves on its own: the
// recordings wait for the Play button.

import { gsap, ScrollTrigger, reducedMotion } from "./site.js";
import { entrance, rises } from "./page.js";

entrance();
rises();

// ---------- the window: the panes turn to face the visitor as it scrolls in ----------

if (!reducedMotion) {
  const phone = matchMedia("(max-width: 760px)").matches;
  const turn = phone ? 10 : 16;
  const scrub = { trigger: ".window", start: "clamp(top 95%)", end: "clamp(center 60%)", scrub: true };
  gsap.fromTo(".pane-before", { rotateY: turn, xPercent: -3, scale: 0.94 }, { rotateY: 0, xPercent: 0, scale: 1, ease: "none", scrollTrigger: scrub });
  gsap.fromTo(".pane-after", { rotateY: -turn, xPercent: 3, scale: 0.94 }, { rotateY: 0, xPercent: 0, scale: 1, ease: "none", scrollTrigger: { ...scrub } });
}

// ---------- the window: the recordings ----------

const videos = [...document.querySelectorAll(".pane video")];
const toggle = document.querySelector(".play-toggle");
const phoneQuery = matchMedia("(max-width: 760px)");
// WebM where the browser plays it (Chrome, Edge, Firefox; Playwright's Chromium has no H.264), else MP4.
const webm = videos[0]?.canPlayType('video/webm; codecs="vp9"') !== "";
const sourceFor = (v) => (phoneQuery.matches ? (webm ? v.dataset.phoneWebm : v.dataset.phone) : (webm ? v.dataset.desktopWebm : v.dataset.desktop));

// The capture script runs the page on a paused clock (Playwright's clock API). A
// playing video ignores that clock and would race ahead in the recording, so with
// ?capture in the address the videos are not played but stepped to the page's own
// time each frame. Only for recordings: each step is a seek, and Chromium cancels
// and restarts its media reads on every seek, which check 1 would count as failures.
const automated = new URLSearchParams(location.search).has("capture");

let wanted = !reducedMotion;   // the visitor's choice; reduced motion starts paused
let visible = false;
let ready = false;             // nothing loads until the page itself has finished loading

function load(v) {
  const src = sourceFor(v);
  if (v.dataset.loaded === src) return;
  v.dataset.loaded = src;
  if (automated) {
    // Loaded whole first, so a seek never waits on the network and each recorded
    // frame shows the right moment.
    fetch(src).then((r) => r.blob()).then((blob) => {
      if (v.dataset.loaded !== src) return;
      v.src = URL.createObjectURL(blob);
      v.load();
    });
    return;
  }
  v.src = src;
  v.load();
}

let clockStart = null;
function step(now) {
  if (!(wanted && visible && ready)) { clockStart = null; return; }
  clockStart ??= now;
  for (const v of videos) {
    if (v.readyState >= 1 && v.duration) v.currentTime = ((now - clockStart) / 1000) % v.duration;
  }
  requestAnimationFrame(step);
}

function update() {
  toggle.querySelector(".play-text").textContent = wanted ? "Pause" : "Play";
  toggle.classList.toggle("is-paused", !wanted);
  const play = wanted && visible && ready;
  for (const v of videos) {
    if (play) {
      load(v);
      if (automated) { v.pause(); } else { v.play().catch(() => {}); }
    } else v.pause();
  }
  if (play && automated && clockStart === null) requestAnimationFrame(step);
}

for (const v of videos) {
  const screen = v.closest(".pane-screen");
  const shown = () => screen.classList.add("is-playing");
  v.addEventListener("playing", shown);
  v.addEventListener("seeked", shown);
}

if (videos.length && toggle) {
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    wanted = !wanted;
    // Start both from the top together when the visitor presses play.
    if (wanted) for (const v of videos) if (v.readyState >= 1) v.currentTime = 0;
    update();
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }, { threshold: 0.2 })
    .observe(document.querySelector(".window"));
  phoneQuery.addEventListener("change", () => {
    for (const v of videos) { delete v.dataset.loaded; v.closest(".pane-screen").classList.remove("is-playing"); }
    update();
  });
  const begin = () => { ready = true; update(); };
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(begin, { timeout: 2000 }) : setTimeout(begin, 500));
  if (document.readyState === "complete") idle(); else addEventListener("load", idle, { once: true });
  update();
}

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
