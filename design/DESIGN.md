# Kestrel Labs design

Frozen at the stage 3b checkpoint. Stage 4a builds the site from this file, `tokens.css` and the reference screenshots in `reference/`. Check 6 compares the finished site against them.

The direction is B, "hover", with A's exploded labels as the second scroll scene (owner's choice at stage 3a). The idea: a kestrel holds still in moving air. Everything is quiet around one loud thing, a kestrel made of glass shards.

The rough version that proves it is `proof/` (run it with `npm run proof:dev` in `design/`).

## Tokens

`tokens.css` is the only place a colour or font family is written. Stage 4a copies it unchanged to `src/styles/tokens.css`. Everything else uses its custom properties: CSS with `var()`, the logo SVGs with `var()` or `currentColor`, and the 3D piece reads the colour tokens from the page with `getComputedStyle` and passes them to its shaders. No colour is written in shader code.

## Colour

| Token | Hex | Role |
|---|---|---|
| `--color-night` | `#0D1330` | Top of the sky, page background, footer; text on the haze band |
| `--color-dusk` | `#273670` | Middle of the sky; hover state of a night button |
| `--color-haze` | `#6E80B9` | Horizon; the closing band |
| `--color-frost` | `#EEF2FB` | Text and the glass on dark; light buttons |
| `--color-frost-dim` | `#AEB9D9` | Quiet text, idle links, second facet shade |
| `--color-ember` | `#FFBE7A` | The last of the sun: tail band, the one rule beside the hint, callout dots, the rim light in 3D. Never text. |
| `--color-white` | `#FFFFFF` | Hover state of a frost button only |

Rules:

- Cold blues with one warm light. Ember appears in small amounts only; if a screen has more than one ember element besides the tail band, remove one.
- The sky behind every scroll scene: `linear-gradient(night 0%, dusk 60%, mix(dusk 55%, haze) 100%)` with an ember glow at 22% strength rising from below the bottom edge. The horizon was darkened from plain haze in stage 3b so body text at the bottom of the screen passes contrast (see below).
- Translucent colours are made with `color-mix(in srgb, var(--token) N%, transparent)`, never with a written rgba value.

Contrast, measured (WCAG ratio):

| Pair | Ratio |
|---|---|
| frost on night | 16.2 |
| frost on dusk | 10.1 |
| frost-dim on night | 9.3 |
| frost-dim on dusk | 5.8 |
| night on haze (closing band) | 4.7 |
| frost on the sky's lightest point behind text (sampled from screenshots, 1920×1080 and phone) | 4.7 |
| frost on plain haze | 3.4: not allowed for body text |

## Type

Two families, both free (SIL Open Font License), self-hosted from Fontsource, variable weight, latin subsets load first:

- **Unbounded** (`--font-display`): headings, the wordmark, callout names. Wide, geometric, slightly soft; it reads as engineered without looking like a terminal.
- **Geist Mono** (`--font-body`): body text, navigation, buttons, small labels. The site is about code; the mono body is the second voice.

| Token | Value | Use |
|---|---|---|
| `--text-hero` | `clamp(30px, 3.7vw, 104px)` | Hero headline, weight 480, line height 1.04, tracking -0.035em |
| `--text-h2` | `clamp(26px, 2.9vw, 84px)` | Scene headings, line height 1.1, tracking -0.03em |
| `--text-h2-band` | `clamp(30px, 4vw, 112px)` | Closing band heading, weight 500, line height 1, tracking -0.04em |
| `--text-h3` | `clamp(16px, 0.55vw + 10px, 24px)` | Callout names, weight 500 |
| `--text-body` | `clamp(14px, 0.4vw + 9.5px, 19px)` | Body, line height 1.55 |
| `--text-small` | `clamp(12px, 0.3vw + 8px, 16px)` | Callout jobs |
| `--text-nav` | `clamp(13px, 0.3vw + 9px, 17px)` | Navigation, footer |
| `--text-wordmark` | `clamp(13px, 0.42vw + 8px, 19px)` | Wordmark: weight 560, tracking 0.06em, capitals (the only capitals on the site) |

Headlines use `text-wrap: balance`. Reading text stays under about 40 characters a line in side columns and 60 in full columns.

## Space and layout

- **Grid:** 12 columns, edge to edge, gutter `--gutter` (12 to 28 px). Side margin `--margin` (16 to 64 px). Nothing sits in a narrow centred column.
- **Width:** content stops growing at `--max` (2560 px); backgrounds run to the window's edges. Full-width bands pad with `max(var(--margin), (100vw - var(--max)) / 2 + var(--margin))`.
- **Navigation:** fixed, `--nav-h` tall (56 to 100 px), wordmark left, links right, over a soft band of night that fades out downwards. Phones under 760 px hide the wordmark text and the Home link.
- **Hero:** one screen. Headline bottom-left over columns 1 to 7; intro and the pointer hint bottom-right over columns 9 to 12. Phones stack them under the bird.
- **Scroll scenes:** a sticky one-screen stage inside a section 3 screens tall, so each scene lasts about 2 screens of pinned scrolling plus the screen that brings it in. Scene text sits in columns 1 to 4.
- **Closing band:** haze, night text, heading over columns 1 to 7, then the two links.
- **Spacing steps:** `--space-1` 0.5em, `--space-2` 1em, `--space-3` 1.6em, `--space-4` 2.4em; sections `--space-section` (80 to 220 px).
- **Shapes:** buttons are pills (`--radius-pill`). Everything else is square. Rules and borders are 1 px (`--rule`).

## Motion

Short and hard-eased for the interface, physical for the 3D, scrubbed for scroll.

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.35, 0, 0, 1)` | Every interface transition |
| `--ease-entrance` | `cubic-bezier(0.22, 1, 0.36, 1)` (GSAP `power3.out`) | The page-load sequence |
| `--dur-quick` | 0.25 s | Hover and focus |
| `--dur-base` | 0.4 s | Menus and reveals that answer a click |
| `--dur-entrance` | 1 s | Headline and intro on load |
| `--dur-draw` | 1.4 s | The logo outline drawing itself |
| `--dur-fade-3d` | 1.2 s | The canvas fading in once drawn |
| `--scroll-lag` | 0.1 | Share of the distance the 3D closes each frame when following the scroll |

- **One entrance:** the logo outline draws itself (stagger 0.08 s), the ember band fades in at 0.9 s, the headline rises 24 px and fades in from 0.1 s, the intro fades in from 0.4 s. Nothing else animates on load. The headline is HTML and paints at once; the 3D fades in when ready. No loading screen.
- **Scroll:** Lenis smooth scrolling (lerp 0.1) driving GSAP ScrollTrigger. Scene text is scrubbed (moves with the scroll, no easing of its own): 30 px rise and fade in, 30 px rise and fade out.
- **Hover:** links change colour; pill buttons brighten and grow to 1.03.

### The 3D piece

One shard system, about 440 glass shards on desktop and 240 on phones, each a thin triangular prism. Every shard has two shapes: its piece of the kestrel mark, and its piece of a flat panel the shape of a browser window. Scroll moves it between them.

| Moment | What the shards do |
|---|---|
| Hero | Glass kestrel, slight random tilt per shard so facets catch the light; bobs gently. The pointer pushes shards and its speed blows them like wind; they spring back. Wing tips flutter. Dust drifts. |
| Scene 1, in | The shards fly out and assemble, left to right, into a panel showing the real one-prompt site (stage 2 capture). Panel on the right at desktop, above the text on phones. |
| Scene 1, hold | The panel scrolls through the before site. |
| Scene 1, out | The panel shatters, the pieces still carrying the capture, spin out, and re-form the glass kestrel, their capture fading into glass as they land. |
| Scene 2 | The kestrel turns to a three-quarter view, the shards fuse into the mark's 13 solid facets, and the facets separate in layers along one axis. A callout line draws to five pieces in turn, each naming a tool. |

Rules for the piece:

- Lit by a cool moon light from above left and the ember sun low behind on the right; it reflects a sky worked out in the shader from the colour tokens.
- Facet shades when solid: head, left body half and tips frost; right body half, inner wings and left tail half frost-dim; mid wings and right tail half haze; tail band ember.
- Text never goes inside the canvas. The callouts are HTML labels placed beside the pieces.
- Performance: per-frame motion runs in the vertex shader, and the whole piece runs in a web worker on an OffscreenCanvas, so the page's main thread only sends scroll and pointer numbers. Browsers without OffscreenCanvas run it on the main thread.

### Reduced motion

With reduced motion set, there is no canvas, no smooth scrolling and no entrance. The hero shows the outline mark drawn large; scene 1 shows the before capture as a still image beside both pieces of text; scene 2 shows the five tools as a row of labels. All text is at full opacity.

## Logo

Generated from the mark's geometry by `logo/build-logos.mjs`; see them together on `logo/index.html` (served by `node serve.mjs`, at `/logo/`).

| File | Use |
|---|---|
| `logo/mark-outline.svg` | The site's logo, in the navigation at 34 to 56 px, drawn on load. Lines `currentColor`, tail band ember. |
| `logo/mark-outline-large.svg` | The same with a thin stroke, for large sizes and the reduced-motion hero. |
| `logo/mark-facets.svg` | The 13 solid facets, for avatars and the favicon. Dark backgrounds only. |
| `logo/mark-shards.svg` | The mark cut like the glass kestrel, for large uses such as the video's end card. Not below 32 px. |
| `logo/lockup-outline.svg` | Mark and wordmark side by side, for the video and profiles. Its wordmark is live text and needs Unbounded loaded. |

Clear space around the mark: half its height. The wordmark is always "Kestrel Labs" in Unbounded capitals at weight 560.

Left for later stages: the favicon file needs literal colours, because a browser tab cannot read the page's tokens; stage 4a writes it from `tokens.css` with a small script, so the hex values still come from one place. The wordmark as outlines, if the video needs it without the font, is a stage 6 question.

## Reference screenshots

`reference/` holds the frozen look at 2560×1440, 1920×1080 and 390×844: each scroll moment of the rough version, the full page, and the reduced-motion version. Check 6 compares the real site against these by eye.

## What the rough version does not settle

- The logo. The outline stays for now; the owner finds it too thin beside the wordmark. Replacements are on `logo/compare.html` (A solid, B facets, C fine line). Decide before the stage 4a Home recordings.

- Copy is a working draft; the owner edits it at stage 4b.
- Navigation on phones shows three links in a row; a menu button may replace them if About and Projects need more room.
- During the shatter on phones, light shards pass behind the scene heading for about half a screen of scrolling. Acceptable now; watch it in stage 4a.
