# References

Read in the browser on 16 December 2026 at 1920×1080, from the owner's picks in `notes/reference-picks.md`. Numbers come from the pages' computed styles. These are references, not templates: nothing here copies their images, text or code.

## Apple, AirPods Pro

- **Type:** one family (SF Pro Display and Text), weight 600 for every heading. Hero headline 64px with 68px line height and slightly negative tracking (-0.009em); section headings 56px; feature headings 28px; body 17px.
- **Spacing:** the hero is exactly one screen tall (1080px) on a pale grey (#F5F5F7), product centred, headline and price pinned bottom-left. Sections open with 160px of space above. Wide content stops at 1680px, reading text at 1260px.
- **Motion:** scroll scenes are sticky: a 1080px stage pinned inside a 2,700px section, so each scene lasts about 2.5 screens of scrolling. The favourite part, the case opening to show the parts inside, is a scroll-scrubbed sequence. Interface transitions are short: 0.24 to 0.32s, `cubic-bezier(0.4, 0, 0.6, 1)`.
- **What to take:** one idea per screen, a product you can read at a glance, scroll that takes the object apart. Calm pacing: 2 to 3 screens per scene.

## basement.studio

- **Type:** one family (Geist), weight 600 everywhere, sizes from 12px to 98px. Headline 98px on an 88px line (0.9) with -0.04em tracking: very tight, very confident. Section heading 76px, project titles 38px, body 20px on a 1.0 line.
- **Spacing:** a 12-column grid that runs edge to edge: 16px side margins and 12px gutters at 1920 wide. Nothing sits in a narrow column. The "trusted by" logos sit in a grid of hairline-bordered cells.
- **Colour:** black, three greys, and colour only in the artwork.
- **Motion:** a 3D scene (their studio, with the playful extras) is the first screen; text and grid follow. Interface transitions 0.3s `cubic-bezier(0.4, 0, 0.2, 1)`.
- **What to take:** full-width grid, huge tight type, one typeface, restraint around one piece of artwork, a playful object you can play with.

## Lusion

- **First impression:** a loading counter runs for about 8 seconds before anything appears. The owner asked for the opposite, so do not copy this.
- **Type:** one family (Aeonik), weight 400, sizes up to 192px with -0.02em tracking. Body 29px on a 1.4 line.
- **Layout:** pale lavender-grey page (#F0F1FA) with the 3D in a big rounded panel (22px radius), 96px side padding.
- **3D:** glossy, rounded shapes in a physics simulation; the cursor pushes them and they collide and settle. Three colours only (blue, white, black).
- **Motion:** strong ease-out on everything: 0.3 to 0.5s, `cubic-bezier(0.4, 0, 0.1, 1)` and `cubic-bezier(0.35, 0, 0, 1)`.
- **What to take:** the 3D answers the mouse with believable physics. A limited palette for the 3D. Sharp ease-out timing.

## Igloo Inc

- **Build:** the whole page is one WebGL canvas; even the text is drawn in WebGL, and scrolling drives the scene instead of moving a page. Not something to copy: text in a canvas cannot be read by screen readers or found by search, and it would fail check 4.
- **Colour:** monochrome cool grey (page #A0A5B1), white highlights, fog for depth.
- **Type:** small text pinned to the corners, a mono face for the mission text. The 3D carries the page.
- **Motion:** the igloo builds itself from blocks; scrolling moves the camera and pulls the scene apart; light colour fringing as it moves.
- **What to take:** an object made of pieces that assembles and comes apart, fog and depth, plain surroundings.

## Raycast, "Build the perfect tools" section only

- **Look:** dark, with a faint grid of hairline cells. Isometric line drawings of objects; flat panes stack and separate in 3D as you scroll. Heading in Inter 56px, weight 400.
- **Length:** the section is about 2,700px, roughly 2.5 screens, like Apple's scenes.
- **What to take:** an exploded, layered view drawn with lines, on a grid that explains structure.

## Rules this gives the directions

1. **Fast first screen.** The headline and logo appear at once as HTML; the 3D fades in when ready. No loading screen.
2. **Fill the screen.** Full-width grids with small side margins (16 to 48px), not a centred column. Text blocks keep readable line lengths inside the grid.
3. **One typeface does most of the work.** Every reference uses a single family for nearly everything, with tight tracking on big sizes. The second font has a narrow job.
4. **Scenes last 2 to 3 screens** of scrolling, pinned and scrubbed.
5. **Interface motion is short and eases out hard:** 0.25 to 0.5s. Scroll-scrubbed motion is linear to the scroll, with a short smoothing lag.
6. **The 3D is the one loud thing,** made of pieces that answer the mouse and come apart on scroll. Everything around it is quiet.
7. **Text stays in HTML,** never inside the canvas.

## The "before" site, for contrast

The stage 2 site is white with navy text, wheat and gold field illustrations, a rust accent, and Archivo with JetBrains Mono. The directions avoid that palette and those fonts so the change is obvious.
