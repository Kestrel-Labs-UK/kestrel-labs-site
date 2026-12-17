// Stage 5b (SPEC.md): writes one page per text treatment, plus the current site
// for comparison. Every page has the same markup, copied from the built site:
// About's "How I work" and the Projects write-up's stage 3b. Pages differ only in
// their treatment.css. They load the real site's stylesheets from /site/styles/,
// so what changes is the treatment and nothing else. They also run the site's
// scroll motion (shared/motion.js), so the kestrel draws itself as on About.
//
//   node treatments/build.mjs       (from design/)
//   node serve.mjs                  then http://localhost:5180/treatments/

import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const TREATMENTS = [
  { dir: "current", name: "The current site", note: "Unchanged, for comparison. Not a treatment." },
  { dir: "a-instrument", name: "A: Instrument Sans", note: "Proportional sans paragraphs, quiet frost-dim body, ember on figures and step numbers." },
  { dir: "b-newsreader", name: "B: Newsreader", note: "Serif paragraphs for long reading, bright body, ember on figures, step numbers and the place in the contents." },
  { dir: "c-mono", name: "C: Geist Mono, tuned", note: "Monospace paragraphs kept, for comparison: lighter and quieter body, heavier headings, ember accents." },
];

const MARK_LINES = `<g class="mark-lines" fill="none" stroke="currentColor" stroke-width="WIDTH" stroke-linejoin="round"><polygon points="50,6 54.5,11.5 50,17 45.5,11.5"></polygon><polygon points="50,14 43.5,24 45.5,54 50,60 54.5,54 56.5,24"></polygon><polygon points="43.5,24 21,26 1,42 24,41 44.8,44"></polygon><polygon points="56.5,24 79,26 99,42 76,41 55.2,44"></polygon><polygon points="45.5,54 50,60 54.5,54 58,79 58.6,84.5 50,89 41.4,84.5 42,79"></polygon></g><polygon class="mark-band" points="42,79 50,82 58,79 58.6,84.5 50,89 41.4,84.5"></polygon>`;
const mark = (cls, width) => `<svg${cls ? ` class="${cls}"` : ""} viewBox="-2 0 104 92" aria-hidden="true">${MARK_LINES.replace("WIDTH", width)}</svg>`;

// src/pages/about.astro, "How I work"
const principles = [
  { title: "Plan before code", text: "Every project starts with a written spec: what gets built, how it will be checked, and in what stages." },
  { title: "Claude writes, I judge", text: "Claude Code writes the code. I decide what good looks like, and nothing moves on until I have signed it off." },
  { title: "Show all of it", text: "Each project gets a write-up with every stage, what went wrong and every tool used. The code is on GitHub." },
];

// src/writeups/this-website.md, contents and "Stage 3b". The words are unchanged;
// key figures are wrapped in <span class="fig"> so a treatment can colour them.
const toc = ["The plan", "Stage 1: Recording setup", "Stage 2: One prompt", "Stage 3a: Three directions", "Stage 3b: Prove the risky parts", "Stage 4a: Home", "Stage 4b: About and this page", "What’s next"];
const CURRENT = 4;
const stage3b = `<h2 id="stage-3b-prove-the-risky-parts">Stage 3b: Prove the risky parts</h2>
<p>Before freezing the look, Claude built a rough version of the two riskiest parts. The first is the transformation on Home: the glass kestrel breaks apart, its shards become a panel showing the real one-prompt site, and then it shatters back into the bird. The second is the 3D piece itself.</p>
<p>The first speed score was <span class="fig">77 to 80</span> on a phone. The cause was the browser starting its graphics, which froze the page for a moment. Moving the whole 3D piece into a background worker took it to <span class="fig">100</span>, and it keeps scrolling smooth on slow phones.</p>
<p>One more catch: body text near the bottom of the screen sat on the lightest part of the sky, too low in contrast. Lighthouse scored it <span class="fig">100</span> anyway, because it cannot measure text over a gradient. Claude measured it from screenshots and darkened the horizon.</p>`;

function page(t, i) {
  const others = TREATMENTS.map((o, j) => j === i ? `<span aria-current="page">${o.name}</span>` : `<a href="../${o.dir}/">${o.name}</a>`).join("");
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Text treatment ${t.name} · Kestrel Labs stage 5b</title>
<meta name="description" content="${t.note}">
<link rel="stylesheet" href="/site/styles/global.css">
<link rel="stylesheet" href="/site/styles/inner.css">
<link rel="stylesheet" href="/site/styles/about.css">
<link rel="stylesheet" href="/site/styles/projects.css">
<link rel="stylesheet" href="../shared/frame.css">
<link rel="stylesheet" href="treatment.css">
<script type="importmap">
{ "imports": {
  "gsap": "/node_modules/gsap/index.js",
  "gsap/ScrollTrigger": "/node_modules/gsap/ScrollTrigger.js",
  "lenis": "/node_modules/lenis/dist/lenis.mjs"
} }
</script>
<script type="module" src="../shared/motion.js"></script>
</head>
<body>
<!-- Generated by treatments/build.mjs. Edit that, not this. -->
<header class="nav"><a class="brand" href="../" aria-label="Kestrel Labs, all text treatments">${mark("brand-mark", "2.4")}<span class="brand-word">Kestrel Labs</span></a><nav aria-label="Main"><ul class="nav-links"><li class="nav-home"><a href="/">Home</a></li><li><a href="#how-title" aria-current="page">About</a></li><li><a href="#stage-3b-prove-the-risky-parts">Projects</a></li><li><a href="https://github.com/Kestrel-Labs-UK/kestrel-labs-site">GitHub</a></li></ul></nav></header>
<div class="page-sky" aria-hidden="true"></div>
<main id="top">
  <!-- screen 1: About, "How I work" -->
  <div class="wrap about screen-about">
    <div class="about-mark-col" aria-hidden="true"><div class="about-mark">${mark("", "0.8")}</div></div>
    <div class="about-body">
      <section class="about-section" aria-labelledby="how-title">
        <h2 id="how-title" data-rise>How I work</h2>
        <ol class="principles">
${principles.map((p, n) => `          <li data-rise><span class="principle-num" aria-hidden="true">${String(n + 1).padStart(2, "0")}</span><h3>${p.title}</h3><p>${p.text}</p></li>`).join("\n")}
        </ol>
      </section>
    </div>
  </div>

  <!-- screen 2: Projects, the write-up at stage 3b -->
  <section class="wrap writeup screen-writeup" aria-labelledby="writeup-title">
    <aside class="toc"><h2 id="writeup-title" class="label">The write-up</h2><nav aria-label="Write-up sections"><div class="toc-list"><span class="toc-progress" aria-hidden="true"></span><ol>
${toc.map((h, n) => `      <li><a href="#stage-3b-prove-the-risky-parts"${n === CURRENT ? ` class="is-current"` : ""}><span aria-hidden="true">${String(n + 1).padStart(2, "0")}</span>${h}</a></li>`).join("\n")}
    </ol></div></nav></aside>
    <article class="prose">
${stage3b}
    </article>
  </section>
</main>
<footer class="foot"><a href="https://github.com/Kestrel-Labs-UK">GitHub</a></footer>
<nav class="treatment-switch" aria-label="Text treatments">${others}</nav>
</body>
</html>
`;
}

for (const [i, t] of TREATMENTS.entries()) {
  await writeFile(path.join(HERE, t.dir, "index.html"), page(t, i));
  console.log(`wrote treatments/${t.dir}/index.html`);
}
