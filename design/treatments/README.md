# Stage 5b: text treatments

Three ways to set the text on About and Projects, for the owner to choose from (SPEC.md, stage 5b). Each page shows the same two screens, copied from the built site: About's "How I work" and stage 3b of the Projects write-up. A fourth page shows the current site unchanged, for comparison.

Run, from `design/`:

```
node serve.mjs                 # then http://localhost:5180/treatments/
node treatments/build.mjs      # only after changing the markup in build.mjs
```

From the repo root, `node design/serve.mjs` does the same.

The pages load the real site's stylesheets from `src/styles/` (through `/site/styles/` in `serve.mjs`), then `shared/frame.css` (lays the two pieces out as two screens; not part of any treatment), then the treatment's own `treatment.css`. So each page is the live site's styling plus one treatment, and nothing else. `shared/motion.js` runs the site's own scroll scripts from `src/scripts/` (smooth scrolling, the scrubbed rises, the kestrel drawing itself), so the pages move like the real About.

## What a treatment may change

Only these (SPEC.md): which palette colour each kind of text uses, `--color-ember` on text, the paragraph font, and text sizes and weights. No new colours. A new font must be free for commercial use and served from the site itself.

Each `treatment.css` starts with its choices as tokens, ready to move into `src/styles/tokens.css` in stage 5c, then the rules that use them.

## The three

| | A: Instrument Sans | B: Newsreader | C: Geist Mono, tuned |
|---|---|---|---|
| Paragraph font | Instrument Sans (SIL OFL, Fontsource) | Newsreader, with optical sizes (SIL OFL, Fontsource) | Geist Mono, as now |
| Paragraph size, 390 / 1920 / 2560 | 17 / 20 / 23.2 px (revised; first round 16 / 18.1 / 20.8) | 18 / 20.6 / 23.8 px; first paragraph after a heading 1.12 times larger | 14 / 16.8 / 18 px |
| Paragraph weight, line height | 400, 1.6 | 400, 1.62 | 370, 1.75 |
| Paragraph colour | frost-dim | frost | frost-dim |
| Headings | frost, Unbounded 560 | frost, Unbounded 520 | frost, Unbounded 600 |
| Step numbers | ember, monospace, label size | ember, Unbounded 300, 30 to 64 px | ember, monospace 500, heading size |
| Key figures | ember, 600 | ember, 560 | ember, 600 |
| Place in the contents | frost, its number ember | frost, its number ember | ember |
| Small labels | monospace, frost-dim | monospace, frost-dim | monospace, frost-dim |

All three also:

- raise the write-up's stage headings to 22 to 24 px on phones. They were 16 px, the same as or smaller than the paragraphs;
- step "How I work" titles up to 18 to 27 px (from 16 to 24), so they stand apart from the text under them.

A, revised after the owner chose it: paragraphs 17 to 23.2 px, stage headings 24 to 60 px, "How I work" titles 19 to 32 px, and the contents list up from the small-label size to 13 to 19 px. Same 34em measure, so lines keep their length in characters while the text block grows, filling more of the empty space.

A and B set the write-up's measure in `em` (34em and 31em, about 70 to 75 characters a line). The old `64ch` suited the monospace; a proportional face fits more letters into a `ch`, so lines ran to about 100 characters.

Key figures are wrapped in `<span class="fig">` on these pages. The words are unchanged. If a treatment that colours them is chosen, stage 5c needs a way to mark figures in the Markdown write-up without changing its words.

## Contrast

Text colours on the inner pages' sky (night at the top, dusk at the foot), WCAG ratio: frost 16.2 to 10.1, frost-dim 9.3 to 5.8, ember 11.2 to 7.0. All pass AA for body text. Haze is not used: 2.95 on dusk.
