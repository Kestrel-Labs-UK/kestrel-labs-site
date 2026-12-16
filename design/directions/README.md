# Stage 3a design directions

Three working top sections of the Home page. Each has its own colours, two fonts, motion style and logo treatment, and each shows a different candidate for the site's one 3D or shader piece. All three use the same kestrel mark (`shared/mark.js`), drawn differently.

Run locally from `design/`:

```
npm install
node serve.mjs
```

Then open `http://localhost:5180/directions/`.

Plain HTML and ES modules, no build step. Libraries load from `design/node_modules/` through each page's import map. Fonts are self-hosted from Fontsource packages.

## The mark

A kestrel seen from above, wings spread, built from 13 flat facets: head, two body halves, three facets per wing, tail and tail band. The geometry is in `shared/mark.js` so the 3D pieces and the SVG logos match exactly.

## A: exploded view

Calm and technical, like a product page that takes the object apart (Apple, Raycast).

| | |
|---|---|
| Colours | porcelain `#E8EBEE`, ink `#17202C`, slate `#536073`, mist `#B3BBC6`, cere yellow `#F2B705` (a kestrel's legs and the skin above its beak) |
| Fonts | Instrument Sans (variable width, set narrow and tight for headings) for everything; DM Mono only for the one-line job under each tool name |
| Motion | Slow and eased: the headline rises line by line on load (1.2 s, expo out). Scroll is scrubbed with a short smoothing lag. The bird turns to a three-quarter view, then separates into layers along one axis, and a callout line draws to each piece. |
| Logo | Solid facets in ink and slate with the yellow tail band; the facets assemble on load |
| 3D piece | Three.js: the mark extruded into 13 solid, bevelled pieces, lit like a studio product shot. It banks with the pointer. |
| Reduced motion | No canvas; a flat SVG of the mark; the five callouts become a row of cards |

## B: hover

Atmospheric and physical (Lusion, Igloo). The idea: a kestrel holds still in moving air.

| | |
|---|---|
| Colours | night `#0D1330`, dusk `#273670`, haze `#6E80B9`, frost `#EEF2FB`, ember `#FFBE7A` (the last of the sun, used only for the tail band and one rule) |
| Fonts | Unbounded (wide display) for headings and the wordmark; Geist Mono for body text |
| Motion | Physical: the logo outline draws itself on load. The bird is a few hundred glass shards on springs; the pointer pushes them away and its speed blows them like wind, then they settle. The wing tips flutter fast while the body stays still. Scrolling scatters the shards around the camera, then gathers them as the bird turns a full circle. Dust drifts in the air. |
| Logo | Outline mark with an ember tail band, wordmark in wide capitals |
| 3D piece | Three.js: about 400 shards (about 120 on phones) cut from the mark, moved on the processor each frame in one mesh, reflecting a dusk sky made in code |
| Reduced motion | No canvas; the outline mark drawn large over the sky |

## C: field marks

Flat, bold and playful (basement). Huge type, a grid of hairline cells, three colours.

| | |
|---|---|
| Colours | cobalt `#2236FF`, sky `#C9D2FF`, paper `#F5F6F8`, black `#000000` |
| Fonts | Bricolage Grotesque (heavy, narrowest width) for headings, buttons and navigation; Instrument Serif for body text |
| Motion | Snappy and springy: the headline letters drop in with a little overshoot. The flat kestrel follows the pointer with a lag; its wings beat fast while its head and body stay level, like a real kestrel hovering. Click or tap it and it drops and comes back. Scrolling opens the art window to the full screen, the print turns over from blue to white, and the bird folds its wings and drops out of frame. |
| Logo | Solid black silhouette; the wings beat when you point at it |
| 3D piece | A Three.js fragment shader: wind drawn as an ordered-dither print in big dots. The pointer stirs a swirl into it, and the air parts around the bird. |
| Reduced motion | No canvas; a static dot pattern in the art window; the bird stays still |

## What is not decided yet

- Copy is a first draft for comparing looks, not final wording.
- Every direction loads the libraries unbundled from `node_modules`. Stage 3b measures the real performance once the chosen direction is built with a bundler.
- The "before" to finished transformation is not in any direction; it is built in stage 3b.
