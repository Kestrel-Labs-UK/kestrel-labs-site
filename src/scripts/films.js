// The silent films on the project pages and the list. Nothing loads until the page
// itself has finished, and each group plays only while it is on screen. One button
// plays and pauses them all. With reduced motion they wait for that button.

import { reducedMotion } from "./site.js";

// The capture script runs the page on a paused clock (Playwright's clock API). A
// playing video ignores that clock and would race ahead in the recording, so with
// ?capture in the address the videos are not played but stepped to the page's own
// time each frame. Only for recordings: each step is a seek, and Chromium cancels
// and restarts its media reads on every seek, which check 1 would count as failures.
const automated = new URLSearchParams(location.search).has("capture");
const phoneQuery = matchMedia("(max-width: 760px)");

/** @param {{ el: Element, videos: HTMLVideoElement[] }[]} groups */
export function films(groups) {
  const videos = groups.flatMap((g) => g.videos);
  const toggle = document.querySelector(".play-toggle");
  if (!videos.length || !toggle) return;
  // WebM where the browser plays it (Chrome, Edge, Firefox; Playwright's Chromium has no H.264), else MP4.
  const webm = videos[0].canPlayType('video/webm; codecs="vp9"') !== "";
  const sourceFor = (v) => (phoneQuery.matches ? (webm ? v.dataset.phoneWebm : v.dataset.phone) : (webm ? v.dataset.desktopWebm : v.dataset.desktop));

  let wanted = !reducedMotion;   // the visitor's choice; reduced motion starts paused
  let ready = false;
  const visible = new Set();     // the groups on screen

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
    if (!(wanted && visible.size && ready)) { clockStart = null; return; }
    clockStart ??= now;
    for (const v of videos) {
      if (v.readyState >= 1 && v.duration) v.currentTime = ((now - clockStart) / 1000) % v.duration;
    }
    requestAnimationFrame(step);
  }

  function update() {
    toggle.querySelector(".play-text").textContent = wanted ? "Pause" : "Play";
    toggle.classList.toggle("is-paused", !wanted);
    for (const g of groups) {
      const play = wanted && ready && visible.has(g);
      for (const v of g.videos) {
        if (!play) { v.pause(); continue; }
        load(v);
        if (automated) v.pause(); else v.play().catch(() => {});
      }
    }
    if (automated && wanted && ready && visible.size && clockStart === null) requestAnimationFrame(step);
  }

  for (const v of videos) {
    const screen = v.closest(".pane-screen");
    const shown = () => screen.classList.add("is-playing");
    v.addEventListener("playing", shown);
    v.addEventListener("seeked", shown);
  }

  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    wanted = !wanted;
    // Start them from the top together when the visitor presses play.
    if (wanted) for (const v of videos) if (v.readyState >= 1) v.currentTime = 0;
    update();
  });
  for (const g of groups) {
    new IntersectionObserver(([entry]) => { if (entry.isIntersecting) visible.add(g); else visible.delete(g); update(); }, { threshold: 0.2 }).observe(g.el);
  }
  phoneQuery.addEventListener("change", () => {
    for (const v of videos) { delete v.dataset.loaded; v.closest(".pane-screen").classList.remove("is-playing"); }
    update();
  });
  const begin = () => { ready = true; update(); };
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(begin, { timeout: 2000 }) : setTimeout(begin, 500));
  if (document.readyState === "complete") idle(); else addEventListener("load", idle, { once: true });
  update();
}
