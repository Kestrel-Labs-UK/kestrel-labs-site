// Home: the one page-load sequence, the scene text scrubbed with the scroll, and
// the 3D piece, which loads as its own chunk once the page is idle so the headline
// paints at once. Its drawing runs in a web worker (kestrel/kestrel-worker.js).
// With reduced motion none of this runs: the page is laid out still by CSS.

import { gsap, ScrollTrigger, reducedMotion, seconds } from "./site.js";

if (!reducedMotion) {
  // The one orchestrated entrance: the logo outline draws itself, the headline settles.
  gsap.set(".brand-mark .mark-lines polygon", { strokeDasharray: 400, strokeDashoffset: 400 });
  gsap.timeline({ defaults: { ease: "power3.out" } })
    .to(".brand-mark .mark-lines polygon", { strokeDashoffset: 0, duration: seconds("--dur-draw"), stagger: 0.08 })
    .from(".brand-mark .mark-band", { autoAlpha: 0, duration: seconds("--dur-base") }, 0.9)
    .from(".hero-title", { autoAlpha: 0, y: 24, duration: seconds("--dur-entrance") }, 0.1)
    .from(".hero-side", { autoAlpha: 0, duration: seconds("--dur-entrance") }, 0.4);

  // Scene text is scrubbed: it moves with the scroll and has no easing of its own.
  // Opacity, not autoAlpha: text that is off stage stays in the accessibility tree.
  const scrub = (target, vars, trigger, start, end) =>
    gsap.fromTo(target, vars.from, { ...vars.to, ease: "none", immediateRender: vars.immediate ?? true, scrollTrigger: { trigger, start, end, scrub: true } });
  const rise = { from: { opacity: 0, y: 30 }, to: { opacity: 1, y: 0 } };
  const leave = { from: { opacity: 1, y: 0 }, to: { opacity: 0, y: -30 }, immediate: false };
  // Scene 1: beat 1 while the before site is on screen, beat 2 while it re-forms.
  scrub(".beat-1", rise, ".before", "top 10%", "top -25%");
  scrub(".beat-1", leave, ".before", "top -90%", "top -105%");
  scrub(".beat-2", rise, ".before", "top -105%", "top -125%");
  scrub(".beat-2", leave, ".before", "top -185%", "top -200%");
  // The prompt types itself out as the before site assembles, then leaves with beat 1.
  // Each letter is its own span in a copy hidden from screen readers; the sentence
  // itself stays readable to them in one piece.
  const promptText = document.querySelector(".prompt-text");
  if (promptText) {
    const text = promptText.textContent;
    const shown = document.createElement("span");
    shown.setAttribute("aria-hidden", "true");
    for (const ch of text) { const c = document.createElement("span"); c.textContent = ch; shown.append(c); }
    const spoken = document.createElement("span");
    spoken.className = "sr-only"; spoken.textContent = text;
    promptText.replaceChildren(spoken, shown);
    const letters = [...shown.children];
    let caret = -1;
    const setCaret = (i) => { if (i === caret) return; letters[caret]?.classList.remove("is-caret"); letters[i]?.classList.add("is-caret"); caret = i; };
    gsap.set(letters, { opacity: 0 });
    gsap.to({}, {
      ease: "none",
      scrollTrigger: {
        trigger: ".before", start: "top 30%", end: "top -30%", scrub: true,
        onUpdate: (st) => {
          const n = Math.round(st.progress * letters.length);
          letters.forEach((l, i) => { l.style.opacity = i < n ? 1 : 0; });
          setCaret(n > 0 ? n - 1 : -1);
        },
      },
    });
  }
  scrub(".prompt", rise, ".before", "top 40%", "top 10%");
  scrub(".prompt", leave, ".before", "top -90%", "top -105%");
  // Scene 2: the tools.
  scrub(".parts-copy", rise, ".parts", "top 20%", "top 0%");
  scrub(".parts-copy", leave, ".parts", "bottom 120%", "bottom 100%");

  // The method steps in the closing band rise one after another as it scrolls in, also scrubbed.
  gsap.fromTo(".method li", rise.from, {
    ...rise.to, ease: "none", stagger: 0.15,
    scrollTrigger: { trigger: ".method", start: "top 100%", end: "top 60%", scrub: true },
  });

  const start = () => import("./kestrel/kestrel.js").then((m) => m.start({ ScrollTrigger, gsap }));
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300));
  requestAnimationFrame(() => requestAnimationFrame(idle));
}
