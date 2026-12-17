# Build log

One entry per stage checkpoint: what was built, tools added and why, problems hit and how they were resolved. The Projects write-up is drafted from this file.

## Stage 1: Recording setup (16 December 2026)

### Built

- Repo folder with `git init` (branch `main`), `SPEC.md`, this log and a `.gitignore`. `footage/` and `node_modules/` are ignored.
- `capture/capture.mjs`, the capture script. Run from `capture/`:

  ```
  node capture.mjs <url-or-folder> <stage> [--name label] [--speed 0.6] [--fps 60]
  ```

  A folder is served by a built-in plain static file server, so the stage 2 site and the design directions can be captured without a separate server. Output goes to `footage/stage-<stage>/`:
  - `<name>_scroll_desktop_2560x1440.mp4` and `<name>_scroll_phone_1080x1920.mp4` (360×640 at device scale 3), H.264 at 60 fps;
  - `<name>_screenshot_desktop_2560x1440.png` and `<name>_screenshot_phone_390x844.png`, full page.

### How the recordings work

Playwright's built-in video recording was not used: it records at a low bitrate and an uneven frame rate, which shows as blurry text and stutter in a showcase video. Instead the script pauses the page's clock (timers, `requestAnimationFrame`, `Date`, `performance.now`) with Playwright's clock API, then for each frame scrolls one step, advances the clock by exactly one frame and takes a screenshot. ffmpeg joins the frames. The result is smooth and sharp at the exact output size however slow the machine is, and GSAP, Lenis and Three.js animations play at their true speed because they run on that clock.

The scroll eases in and out, holds 1 s at the top and 1.5 s at the bottom, and moves at 0.6 screen heights per second by default. The page is scrolled once in real time before recording so lazy-loaded images are present.

Known limit: CSS transitions and CSS animations run on the browser's real clock, not the paused one, so they can look faster in the recording than in real use.

### OBS setup

Settings are applied by script, not by hand, so they can be re-applied or rolled back. `capture/obs-apply.ps1` closes OBS, runs `capture/obs-setup.mjs`, then reopens OBS. The setup script backs up OBS's three config files (`*.kl-backup-<time>`) before changing them. It must run in the owner's own terminal: the Claude desktop app's shell writes to a private copy of `%APPDATA%`, which OBS never sees.

Hardware it was tuned for: Ryzen 7 9800X3D, RTX 5070 Ti, Dell 2560×1440 main screen, XLR mic into an Elgato Wave:XLR.

| Setting | Value | Why |
|---|---|---|
| Canvas and output | 2560×1440, 60 fps | The main screen's own size, so text is never scaled while recording. It scales down cleanly to 1920×1080 for YouTube, and a 1080×1920 vertical crop still has full detail. |
| Video encoder | NVENC H.264, constant quality 16, slowest preset, high quality tune, two-pass | The graphics card does the work, so recording costs the processor nothing. Quality 16 keeps small text sharp. |
| Keyframes | every 1 s | Cuts land cleanly when editing. |
| File | Hybrid MP4 to `footage/obs-inbox/` | Plays anywhere and survives a crash. |
| Audio | 48 kHz, AAC 320 kb/s, four tracks | Track 1 full mix, 2 mic, 3 desktop sound, 4 mic with no effects as a backup for the edit. |
| Mic effects (track 2) | breath reducer (expander, ratio 4, -38 dB), compressor (3:1 at -20 dB), limiter at -1 dB | Cuts breaths between words and evens out level. |
| Scene | "Claude Code": window capture of the Claude app, scaled to fill the frame | Spec: a scene capturing the Claude Code window. |
| Hotkeys | Ctrl+Shift+F9 start, Ctrl+Shift+F10 stop | Recording can start without switching to OBS. |

Resolution: OBS was set to 2560×1440 while the spec said 1920×1080. At the checkpoint the owner changed the spec so OBS, the desktop scroll-throughs, the desktop screenshots and the check viewport are all 2560×1440. 1920×1080 and vertical versions are made from these in the edit.

### Mic

The owner heard breaths, then lip smacks and "whispery" word endings, and believed OBS was the cause. `capture/mic-check.ps1` recorded one take three ways at once: OBS, the mic directly from Windows as uncompressed 24-bit audio, and Wave Link's Stream Mix.

- OBS's no-effects track matched the direct recording to 41 dB: OBS changes nothing audible.
- The direct recording is about -99 dB between words, far quieter than a room normally is, so something before Windows (likely Wave Link's Voice Focus) removes noise. Wave Link's own test recorder may hear the mic before that point, which would explain why it sounded different.
- The breath reducer left the mic track fully silent 34% of the time. The owner still preferred it: less breathing.
- The real fix was mic position. Further back removed smacks and breathing but sounded thinner; the owner settled on slightly closer than that. Do a couple of trial runs before each recording.

Stage 1 test clip: `footage/stage-1/obs-test_2026-12-16.mp4`, 13.5 s, 2560×1440 at 60 fps, mic peaks at -10.7 dB with no clipping, -28.7 LUFS. Quiet by design; bring it up in the edit (about -14 LUFS for YouTube and shorts).

### Tests

- `https://example.com`: both screenshots, a 2.5 s desktop recording at 1920×1080 (re-run at 2560×1440 after the spec change: 2.5 s, 36 s to run, screenshot 2560×1440) and a 4.1 s phone recording at 1080×1920, both H.264 at 60 fps. About 30 s to run.
- `https://gsap.com`, a long page driven by scroll animation: a 17.5 s desktop recording (1,052 frames, 4.7 MB) and a 22.6 s phone recording (1,356 frames, 5.4 MB). Frames pulled from the middle show the scroll animations caught mid-motion and sharp text. About 3.5 minutes to run.

### Tools added

| Tool | Gap it fills |
|---|---|
| Playwright (code library, Chromium only) | Drives the browser for recordings and screenshots. Named in the spec for stage 1. |
| ffmpeg-static | Joins frames into H.264 video, and checks the OBS test clip's audio. No ffmpeg was installed on the machine. npm 11 blocks its install script by default; it was approved for this one package (`allowScripts` in `capture/package.json`). |
| OBS Studio 33.0.3 | Screen recording of the Claude Code window. Named in the spec. Installed with winget. |
| `obs-setup.mjs`, `obs-apply.ps1`, `mic-check.ps1` (own scripts in `capture/`) | Repeatable OBS settings, and a mic test that bypasses OBS. |
| Python with numpy and scipy (already installed) | Comparing the mic recordings. Not part of the project. |

Capture lives in its own `capture/` folder with its own `package.json`, so the repo root stays free for the Astro scaffold in stage 4a.

### Problems and fixes

- The SPEC named the GitHub account `KestrelLabsUK`. The real organisation is `Kestrel-Labs-UK`; SPEC.md was corrected.
- Node warned about too many listeners on ffmpeg's input; the encoder added an error listener per frame. Fixed with one listener.
- The Claude desktop app's shell could not change OBS's settings (its writes to `%APPDATA%` go to a private copy). Settings are applied from the owner's terminal instead.
- ffmpeg could not open the mic by name: the ":" in "Wave:XLR" breaks its parser. The mic is named by its device ID instead. ffmpeg also defaulted to 44.1 kHz; it is now set to 48 kHz.
- `mic-check.ps1` failed when run from another folder: it looked for ffmpeg relative to the current folder. It now looks relative to itself.

## Stage 2: The "before" site (16 December 2026)

### Part A, by the owner

- Attempts: **1**. The first attempt passed the acceptance test.
- Folder: `C:\Users\lukep\KestrelBefore\attempt-1`, empty and outside the Claude Code Projects folder, so no project memory or SPEC.md could load. The session's log confirms it never read or mentioned SPEC.md.
- Prompt, typed once with OBS recording: `Build a website for Kestrel Labs, a brand about building software with Claude Code`. No follow-ups. Claude asked no questions.
- Model: **Opus 5.5** (`claude-opus-5-5`), in the Claude desktop app's Code tab, auto mode. The real build must use the same model.
- Time: prompt sent 19:41:53, finished about 19:46. About 4 minutes.
- Plugins and skills active on the machine (all user scope, none from the kit, none used): project-flow, humanizer, tdd, the-fool, discernment-nudge, compile-research-report. Also the app's built-in skills and connectors (documents, Google Drive, Docs and Sheets, browser, artifacts). No frontend-design, Context7 or Playwright MCP.
- What Claude did: read the Claude app's built-in artifact guidance, including its design topic, before writing; wrote one `index.html`; previewed it in the app's browser pane and fixed three layout problems on its own (hills short of the screen edges, a hard-edged sun glow, a header that was too tall); published a private claude.ai artifact copy. The design guidance is part of the app, not the kit, but it shaped the result and the write-up should say so.
- An earlier run the same day was voided before any file was written: it ran inside the Claude Code Projects folder, so memory loaded and pointed Claude to SPEC.md. It does not count as an attempt.

### Part B

- `before/index.html`: copied unchanged from attempt 1 (SHA-256 `8bfb6441f85a1588278a4ea0ee4ad39ff9a5cd97781d23b275071efe1ddabee6`, same as the source). One file, 26.5 KB, inline CSS, SVG and script. No build step. Its only outside requests are Google Fonts (Archivo, JetBrains Mono).
- The page follows the visitor's light or dark setting (CSS `light-dark()`). The captures show the light version, which is Playwright's default.
- Acceptance test from the repo: served by `python -m http.server`, the page loaded with both fonts, five sections, six field notes and no console messages. The capture script's own static server also served it.
- Footage in `footage/stage-2/`:
  - `part-a_attempt-1_obs_2026-12-16.mp4`: the OBS recording of part A, 4 min 47 s, 2560×1440, 60 fps (moved from `footage/obs-inbox/`).
  - `before_scroll_desktop_2560x1440.mp4`: 6.7 s, 402 frames.
  - `before_scroll_phone_1080x1920.mp4`: 20.7 s, 1,243 frames.
  - `before_screenshot_desktop_2560x1440.png` (2560×5074) and `before_screenshot_phone_390x844.png` (1170×21702 at device scale 3).
  - Capture run: `node capture.mjs ../before 2 --name before`, 3 min 51 s.

### Tools added

None.

### Problems and fixes

- None in part B. Things worth knowing for the video: on phones the nav row runs off the right edge ("Field no…"), and the contact email `hello@kestrellabs.dev` is a domain the owner does not own. Both stay as they are: the "before" site is kept unchanged.

### Checkpoint

The owner signed off the "before" site on 16 December 2026. Verdict: better than expected for one prompt, still clearly the "before". The fake contact domain does not matter; it is part of the one-prompt result.

Note for stage 6: the raw scroll-throughs are source footage, not video. A plain scroll is not engaging, so in the short it gets a small share of the running time and heavy editing.

## Spec change: screen sizes (16 December 2026)

The owner asked that the site work on 1920×1080, what most visitors have, not only on the owner's 2560×1440, and at every size below that. Ultrawide is not a target. With the owner's yes, SPEC.md now has:

- a screen-sizes rule in "Look and motion": fill the screen at 1920×1080 and 2560×1440, work at every width from 360 up, stop growing above 2560;
- 1920×1080 as a third check viewport, so stage 3a directions, the stage 3b frozen reference and stage 4a comparisons use all three sizes;
- a new check 5, screen sizes: each page at ten widths from 360 to 2560 must not be wider than the window. Owner sign-off moves to check 6, and `npm run check` runs checks 1 to 5.

Recordings stay at 2560×1440 and 1080×1920.

To do at the start of stage 3a: the capture script takes screenshots at 2560×1440 and 390×844 only. Add a 1920×1080 screenshot before capturing the directions.

## Stage 3a: Visual identity, three directions (16 December 2026)

### Built

- `design/references.md`: what the owner's five picks do, read in the browser at 1920×1080 with numbers from their computed styles (fonts, sizes, tracking, spacing, scene lengths, transition timing), and seven rules for the directions. Main lessons: one typeface does nearly all the work; scenes last 2 to 3 screens of scrolling; interface motion is 0.25 to 0.5 s with a hard ease-out; full-width grids, not a centred column; the 3D is the one loud thing; no loading screen (Lusion makes visitors wait about 8 s, the opposite of what the owner wants); text stays in HTML (Igloo draws its text in WebGL, which would fail check 4).
- The kestrel mark, `design/directions/shared/mark.js`: a kestrel seen from above, 13 flat facets (head, body halves, three facets per wing, tail, tail band). First version read as a swallow; widened the wing base and lengthened the tail so it reads as a falcon.
- Three directions in `design/directions/`, each a working top section of Home (navigation, a full-screen hero, one scroll scene, a closing band) with its own colours, two fonts, motion style and logo treatment, and each a different candidate for the one 3D piece. Details in `design/directions/README.md`.
  - **A, exploded view** (Apple, Raycast). Light porcelain, blue-black ink, one kestrel yellow. Instrument Sans and DM Mono. A solid 3D kestrel in 13 bevelled pieces banks with the pointer; scrolling turns it and separates it in layers, with a callout naming the tool behind each piece.
  - **B, hover** (Lusion, Igloo). Dusk sky, frost, one warm ember. Unbounded and Geist Mono. A kestrel of about 400 glass shards on springs: the pointer pushes them and its speed blows them like wind, then they settle, so the bird "holds its place in moving air". Scrolling scatters the shards around the camera and gathers them again.
  - **C, field marks** (basement). Cobalt, white, black. Bricolage Grotesque and Instrument Serif. A shader draws wind as a dithered print; a flat black kestrel follows the pointer, wings beating while its head stays still, and drops when clicked. Scrolling opens the art window to full screen, turns the print over and drops the bird into a credits grid.
- Each direction has a reduced-motion version with no canvas and a static mark.
- `design/serve.mjs` serves `design/` at `http://localhost:5180/directions/`. No build step: each page loads GSAP, Lenis and Three.js from `design/node_modules/` through an import map. The repo root stays free for Astro in stage 4a.
- Capture script: added the 1920×1080 screenshot (the to-do from the spec change) and `--path`, to capture one page inside a served folder.

### Tools added

| Tool | Gap it fills |
|---|---|
| frontend-design plugin (project scope) | Design quality. Its guidance changed the plan: my first palettes were cream with a clay accent and near-black with one bright accent, both of which it lists as the commonest generated looks. |
| Context7 plugin (project scope) | Current library documentation for later stages. |
| Playwright MCP server (project scope, `.mcp.json`) | Lets Claude drive a browser in later sessions. |
| GSAP skills plugin, from GreenSock's own marketplace `greensock/gsap-skills` (project scope) | Correct ScrollTrigger and performance patterns. Followed here: register the plugin once, put ScrollTrigger on top-level tweens only, `quickTo`-style pointer following, transforms and opacity only. |
| GSAP 3.15.1, Lenis 1.3.31, Three.js 0.187.0 (npm, in `design/`) | Scroll motion, smooth scrolling, the 3D and shader pieces. |
| Fontsource packages: Instrument Sans, Instrument Serif, Unbounded, Geist Mono, Bricolage Grotesque, DM Mono | Self-hosted fonts, free licences, no requests to Google. |
| Lighthouse 13.8.0 (npm, dev, in `design/`) | Performance and accessibility scores (check 3 from stage 3b). |

Install commands used, each checked against current documentation first: `claude plugin install frontend-design@claude-plugins-official --scope project`, the same for `context7`, `claude mcp add playwright --scope project -- npx @playwright/mcp@latest`, `claude plugin marketplace add greensock/gsap-skills --scope project` then `claude plugin install gsap-skills@gsap-skills --scope project`. Plugins load from the next session; this session read their skill files directly.

### Checks run

- Every direction at 2560×1440, 1920×1080 and 390×844, at the top and mid-scroll: no page errors, no sideways overflow at any of them. Reduced-motion versions checked at 1920×1080.
- Pointer interaction checked by hand in the browser pane: B's shards open around the pointer and spring back.
- Lighthouse, default mobile settings, against the local server. Information only: check 3 is a stage 3b gate, and these pages are unbundled and unminified (2.6 MB each, mostly Three.js).

  | Direction | Performance | Accessibility | First paint | Blocking time |
  |---|---|---|---|---|
  | A | 78 | 100 | 1.1 s | 980 ms |
  | B | 83 | 100 | 1.1 s | 710 ms |
  | C | 100 | 100 | 1.1 s | 30 ms |

  A and B lose points to main-thread work (A builds its lighting environment, B moves every shard on the processor each frame). C is one shader.

### Footage

`footage/stage-3a/`, for each of `direction-a-exploded`, `direction-b-hover`, `direction-c-field`: scroll recordings at 2560×1440 (7.0 to 7.9 s) and 1080×1920 (7.6 to 8.0 s), 60 fps, and full-page screenshots at 2560×1440, 1920×1080 and 390×844. Run from `capture/`: `node capture.mjs ../design 3a --path directions/<name>/ --name direction-<name>`, about 100 to 160 s each.

### Problems and fixes

- First exploded view (A) scattered the pieces in every direction and the bird stopped reading as a bird. Changed to layers along one axis, seen from a three-quarter angle, like an exploded product drawing.
- B's shards looked flat and matte, then too dark once made metallic (they reflected the night sky). Settled on a slight random tilt per shard so facets catch the light, with low metalness.
- B's small hero text was pale on a pale sky; darkened the bottom of the sky and made the text full brightness. The pointer hint now says "drag a finger" on touch screens.
- C's headline broke inside a word on phones ("pro / mpt") because the entrance animation wrapped every letter separately. Letters are now wrapped per word.
- C's reduced-motion version let the art panel cover the headline; it now has a fixed size.
- A's callouts crossed and overlapped on phones; on narrow screens they become a two-column list under the bird, ordered by where their piece is.
- A's closing section had no background, so the exploded bird showed through it in the recording.
- Capture script, `--path`: Git Bash rewrote `/directions/...` into a Windows path. `--path` now takes the page without the leading slash.
- Capture script, a timing race from stage 1: it asked the page clock to pause 1 ms ahead of the time it had just read, and if the request took longer the clock was already past it ("Cannot fast-forward to the past"). It failed once on direction C. It now pauses 500 ms ahead.
- Lighthouse could not start Playwright's full Chromium from the Claude app's shell (`spawn UNKNOWN`, also from plain Node). It runs with Playwright's headless shell instead: set `CHROME_PATH` to `%LOCALAPPDATA%/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-win64/chrome-headless-shell.exe`.

### Checkpoint

The owner chose **B as the base, with A's exploded labelling as the scroll scene** (16 December 2026). C was ruled out first; the choice was between A and B.

Feedback the owner gathered: a relative with long experience in commercial leadership said A is better for showing the technical side and B for showing a concept. A friend in procurement preferred B because its physics are more impressive. The owner liked both: A for the geometric pieces and the tools named on them, the part they are proudest of; B because it is beautiful to look at. The owner also noted that leading with the part the builder is proudest of can be a trap.

Why B as the base:

- The first screen sells the concept (glass kestrel, pointer as wind); the scroll then shows the technical side. First impressions decide whether visitors keep scrolling.
- B's shards suit the stage 3b transformation: the real "before" captures can break into shards and re-form as the finished site, inside the same single 3D piece.
- Physics that react to a finger hold attention in a short vertical video, and a dark "after" against the white "before" site reads in one frame.

What stage 3b builds from this:

- B's palette, fonts (Unbounded, Geist Mono), sky, shards and pointer physics.
- On scroll, the shards gather into A's 13 solid facets; the bird separates in layers along one axis and a callout names the tool behind each piece (Claude Code, Astro, GSAP and Lenis, Three.js, Cloudflare), restyled to B's identity.
- The "before" to finished transformation with the stage 2 captures, done with the same shard system.
- Known cost: B scored 83 for phone performance unbundled, with 710 ms of blocking time from moving every shard on the processor each frame. Move the shard motion into the vertex shader before running check 3.

All three directions stay in `design/directions/` as reference.

## Stage 3b: Visual identity, proof and freeze (16 December 2026)

### Built

- **The rough version of Home**, `design/proof/`, in the chosen direction: B's dusk sky, fonts and glass kestrel, with A's exploded labels. It proves the two riskiest parts, both in one 3D piece:
  - **The "before" to finished transformation**, using the real stage 2 captures (`before_screenshot_desktop_2560x1440.png` and the phone one, compressed to WebP in `design/proof/assets/captures/`). On scroll the glass kestrel's shards fly out and assemble into a flat panel showing the one-prompt site; the panel scrolls through it; then it shatters, the pieces still carrying the capture, and re-forms the glass kestrel.
  - **The 3D piece**: about 440 shards on desktop and 240 on phones. Every shard is one triangle with two shapes, its piece of the kestrel and its piece of the panel, matched so the morph reads as the page breaking and re-forming. Further down the shards fuse into the mark's 13 solid facets, which separate in layers with a callout naming the tool behind five of them. The pointer still blows the glass like wind.
  - Reduced motion: no canvas; the outline mark, the before capture as a still image, the tools as a row of labels.
- **`design/tokens.css`**, the only place a colour or font family is written, and **`design/DESIGN.md`**: colours with measured contrast, fonts, type scale, grid and spacing, motion durations and easing, the 3D piece's behaviour, logo use.
- **Logo**: `design/logo/`, generated from the mark's geometry by `build-logos.mjs`: outline (the site's logo, drawn on load), outline thin-stroke, solid facets, shards, and a lockup with the wordmark. `logo/index.html` shows them all at 16 to 256 px on night and frost.
- **Frozen reference**: `design/reference/`, 30 screenshots (WebP, quality 90, 2.8 MB): six scroll moments at 2560×1440, 1920×1080 and 390×844, plus four reduced-motion moments at each.
- `capture/scene-shots.mjs`: screenshots of chosen scroll moments at the three check viewports, with console errors and sideways overflow reported. A full-page screenshot of a page with pinned scenes shows only one moment of each scene.
- `design/lighthouse.mjs` (`npm run lighthouse`): check 3 on the built proof. Each run starts a fresh browser, so caches are cold like a first visit, and saves the report and Lighthouse's final screenshot to `footage/stage-3b/lighthouse/`.

### Check 3

Lighthouse 13.8.0, default mobile settings, installed Google Chrome, three cold runs on the built proof:

| Run | Performance | Accessibility | First paint | Largest paint | Blocking time |
|---|---|---|---|---|---|
| 1 | 100 | 100 | 0.8 s | 1.8 s | 20 ms |
| 2 | 100 | 100 | 0.8 s | 1.8 s | 20 ms |
| 3 | 100 | 100 | 0.8 s | 0.8 s | 0 ms |

Run with `npm run proof:build` then `node lighthouse.mjs --url http://127.0.0.1:5182/` (reports labelled `final_`). Layout shift 0 in runs 1 and 2, 0.006 in run 3.

Lighthouse's final screenshot shows the kestrel drawn in its emulated phone, so the 3D ran during the test. Lighthouse lists the worker's script (about 137 KB compressed) with a transfer size of 0, so its page weight figure (310 KiB) is low by that much.

### How it got there

- First measurement, with the 3D on the main thread: 77, 99, 100. The two high runs reused the first run's warm shader cache. A first-time visitor has a cold cache, so the script was changed to start a fresh browser per run. Cold: 79, 80, 77, from about 560 to 650 ms of blocking time and a 3.1 s largest paint.
- User Timing marks showed one block of setup: creating the WebGL context (115 to 140 ms on this PC) and rendering three.js's blurred reflection map (130 ms). Lighthouse multiplies main-thread time by about 4 to simulate a phone. While it ran, the headline's fade-in froze, so a visitor would have seen it stutter.
- Replaced three.js's standard material and its reflection map with a small hand-written shader that works out the sky reflection directly. Same look (compared side by side), but no score change: the context creation remained.
- Tested the context settings (power preference, antialiasing), three fresh browsers each: 112 to 145 ms whatever the setting. It is the browser starting its graphics side.
- Moved the whole 3D piece into a web worker drawing to an OffscreenCanvas. The page's main thread now only sends scroll and pointer numbers each frame, and gets back where the callout anchors are. Scores went to 100. This also keeps scrolling smooth on slow phones, which is the point of the metric. Browsers without OffscreenCanvas run the same code on the main thread (`?main-thread` tests it; checked at phone size).
- Stage 3a's note to move the shard motion into the vertex shader was done first: per frame the processor only updates a few numbers, plus the spring offsets of shards the pointer has touched.

### Other checks

- `capture/scene-shots.mjs` on the build at all three viewports, six scroll moments and four reduced-motion moments: no console errors or warnings, no sideways overflow.
- The pointer wind, by hand in the browser pane: shards blow open along the pointer's path and spring back.
- The main-thread fallback (`?main-thread`) at phone size: same scenes.

### Footage

`footage/stage-3b/`: `home-rough_scroll_desktop_2560x1440.mp4` (13.4 s, 806 frames) and `home-rough_scroll_phone_1080x1920.mp4` (14.0 s, 841 frames), full-page screenshots at the three viewports, and the Lighthouse reports. Run from `capture/`: `node capture.mjs http://127.0.0.1:5182/ 3b --name home-rough`, 4 min 24 s. Frames from the middle show every scene in order, so the worker follows the capture script's paused clock (the page sends it the frame time).

### Tools added

| Tool | Gap it fills |
|---|---|
| Vite 8.4.4 (dev, in `design/`) | Bundles and minifies the proof, with Three.js in its own chunk, so check 3 measures what a real build ships. Astro builds with Vite in stage 4a, so the numbers carry over. |
| Google Chrome (already installed) for Lighthouse | Stage 3a ran Lighthouse in Playwright's headless shell. The real browser uses the graphics card, so the 3D runs as it would for a visitor. |
| Pillow (already installed, not part of the project) | Sampling the sky's colour behind text in screenshots, to measure contrast Lighthouse cannot. |

The frontend-design and GSAP skill plugins did not load in this session (it started in the parent folder), so their skill files were read directly, as in stage 3a.

### Problems and fixes

- Body text at the bottom of the screen sat on the lightest part of the sky: 3.1 to 3.4:1 contrast, under the 4.5 needed. Lighthouse scored accessibility 100 anyway, because it cannot measure text over a gradient. The horizon is now a mix of dusk and haze and the ember glow is weaker: lowest measured point 4.7:1.
- Text scrolling up passed under the see-through navigation. A soft band of night now sits behind the navigation.
- In reduced motion the sky gradient stretched over the whole page, so later text sat on pale haze; it is now fixed to the window.
- The pointer hint ("Move your pointer through the kestrel") showed in reduced motion and would show without WebGL, where there is no bird to move. Hidden in both.
- three.js warned on every load where the browser cannot compile shaders in parallel; parallel compiling is now used only where supported.
- Vite resolved its `root` against the folder it was started from; it is now an absolute path, so it runs from any folder.
- A clean-up of old Lighthouse reports was blocked by Claude Code's safety check for deletions it cannot resolve. The early runs stay in `footage/stage-3b/lighthouse/`, labelled `proof_`, `timing_`, `custom-shader_` and `worker_`.

### Checkpoint

The owner approved stage 3b on 16 December 2026 as version 1 to work from, with two notes:

- **Look:** approved for now. The owner wants to play with it in their own browser before giving a full opinion; that happens alongside stage 4a.
- **Logo:** the outline looks too thin and sketchy next to the heavy wordmark. Three replacements were drawn (`design/logo/compare.html`, generated by `build-logos.mjs`): A solid with thin seams (Claude's pick), B the 13 facets in one colour, C a single fine line. The owner chose to keep the current outline for now and perfect it later. Open item: decide the logo before stage 4b, at the latest before the Home recordings at the end of stage 4a.

## Stage 4a: The real build, Home (16 December 2026)

### Built

- **Astro 7.5.2 at the repo root**, scaffolded from the minimal template (`npm create astro@latest -- --template minimal`, in a scratch folder, then copied in, since the root was not empty). Static output, `site` set to `https://kestrel-labs.co.uk`. The template's `AGENTS.md`, `.vscode/` and favicons were not kept.
- **Home**, `src/pages/index.astro`, rebuilt from the approved stage 3b proof: the glass kestrel hero, scene 1 (the real stage 2 capture flies in as a panel, scrolls, shatters and re-forms the bird), scene 2 (13 facets, five tools named), then the closing band and footer. The 3D code moved over almost unchanged into `src/scripts/kestrel/`; the captures into `src/assets/captures/` (byte-identical to the proof's).
- **"How it was built"**: the spec asks for a short section on how the site was built after the transformation. The proof's closing band only pointed to the write-up, so it now holds four steps (spec, baseline, design by proof, checks then sign-off) before the two links. It is the one place Home differs from the frozen reference.
- **Shared layout**, `src/layouts/Base.astro`: navigation (Home, About, Projects, GitHub), footer with the GitHub link only. About and Projects links lead nowhere until stage 4b.
- **Logo**: `src/components/Mark.astro`, the outline mark from the mark's geometry, drawn on load. Still the outline the owner finds too thin; see the checkpoint.
- **Favicon**: `scripts/build-favicon.mjs` (`npm run favicon`) writes `public/favicon.svg`, the 13 solid facets on a night square, taking its hex values from `src/styles/tokens.css` (DESIGN.md's open item).
- **Tokens**: `src/styles/tokens.css` is `design/tokens.css` copied unchanged. One colour was written in shader code in the proof (black, `vec3(0.)`, behind the panel's capture); it is now `uPaper * (1. - vFront)`, the same result with no colour literal.
- **React Bits, two components** in `src/components/reactbits/`, each hydrated only when it scrolls into view, so React (about 65 KB compressed) never loads for a visitor who stays at the top:
  - **VariableProximity** on the closing heading: letters thicken as the pointer nears, using Unbounded's own weight axis (500 to 860). Restyled: the original loads Roboto Flex from Google Fonts; that is removed so it uses the token font. It stays still with reduced motion.
  - **Magnet** on the "Read the project" button: it leans towards the pointer, at most 12 px. Used unchanged; it ignores touch and reduced motion on its own.
  - Credit and source link at the top of each file; React Bits' licence (MIT + Commons Clause, which allows use as part of a website) in `LICENSE.md` beside them. The on-site credits list is stage 4b.
- **The pointer hint** is now added once the bird is drawn, instead of being hidden by CSS when there is no bird. An invisible copy holds its space until then, so the intro does not move.
- **`npm run check`**, `scripts/check.mjs`: builds, then runs checks 1 to 5 on every page found in `dist/`, runs all of them even if one fails, prints a summary table and exits non-zero on any failure. Evidence goes to `check-results/` (ignored by git).

  | Check | How |
  |---|---|
  | 1 | `astro build` exit code, then `tests/clean-load.spec.mjs`: each page at the three viewports, loaded and scrolled to the bottom, fails on any console error, page error, failed request or HTTP error, including from the 3D worker. Also notes whether the 3D started. |
  | 2 | `scripts/check-tokens.mjs`: scans `src/` (comments ignored, `tokens.css` excluded) for hex colours, colour functions, three.js number colours, colour names in colour properties and SVG attributes, and any font-family, font shorthand or `fontFamily` that is not a `var(--font-*)` token. |
  | 3 | `scripts/lighthouse.mjs`: default mobile settings, installed Chrome, a fresh browser per run, three runs per page, median against 80 and 90. Saves each report and its final screenshot. `--runs 1` for a quick loop. |
  | 4 | `tests/reduced-motion.spec.mjs`: at the three viewports, after scrolling top to bottom, every heading, paragraph and link in main and the footer must have size and full effective opacity (own opacity times every parent's); desktop nav links all visible; on phones every place the navigation leads must have a visible link in the header, or a menu button that reveals them (Home is reached by the logo there, as DESIGN.md sets); on 3D pages the canvas hidden and the `data-3d-fallback` mark visible. Saves a full-page screenshot of each. |
  | 5 | `tests/screen-sizes.spec.mjs`: the ten widths at height 900. Fails if the page is wider than the window or scrolls sideways, and, because the body clips sideways overflow, also if any visible text, link or image reaches past either edge. |

- `CLAUDE.md`: `/init` was run once the scaffold and `npm run check` existed, then cut to the check commands and two rules the code cannot show (tokens only, never edit `before/` or the frozen reference). 27 lines.

### Proving the checks can fail

A check that never fails proves nothing, so faults were planted and removed again:

- Check 2: a planted CSS file and JS file with a hex colour, `rgb()`, `red`, `white`, `Color(0xff8800)`, `Color("orange")`, Arial, Helvetica and `fontFamily = "Comic Sans"`. All caught (the last only after widening the rule to assignments). A hex value inside a comment was correctly ignored.
- Checks 1, 4 and 5: a planted `console.error`, a heading at half opacity in reduced motion, and a paragraph 130% of the window wide. 16 tests failed, each with the right message (for example "page is 616px wide in a 360px window").

### Check results

Final `npm run check`, 16 December 2026:

| Check | Result |
|---|---|
| 1a astro build | PASS, exit 0 |
| 2 tokens | PASS, 17 files, 0 problems |
| 1b console | PASS, 3 of 3 viewports, 3D running in all three |
| 4 reduced motion | PASS, 3 of 3 viewports |
| 5 screen sizes | PASS, 10 of 10 widths |
| 3 Lighthouse | PASS, three cold runs: performance 100, 100, 100; accessibility 100, 100, 100; first paint 0.8 s, largest paint 1.8 to 1.9 s, blocking time 0 ms, layout shift 0 to 0.002 |

Lighthouse's final screenshot shows the glass kestrel drawn in its emulated phone.

### Compared with the frozen reference

`capture/scene-shots.mjs` took the same scroll moments as `design/reference/` (0, 1.4, 2.3, 3.4, 5.6 and 7 screens, and four reduced-motion moments) at all three viewports: no console errors, no sideways overflow. Side-by-side sheets are in `footage/stage-4a/compare/side/`. Every moment matches the reference apart from the closing band, which now holds the four steps.

React Bits effects tried by hand in the browser pane: the heading's letters near the pointer go heavy and the button moves towards the pointer.

### Spec review

The review subagent from SPEC.md found no gaps in what is due at 4a. It raised three minor points: there was no fallback if the 3D worker file itself failed to load (fixed: the still mark shows); a stray log file in the repo root (removed); and on phones, dragging a finger may scroll the page rather than blow the shards, so the touch hint may promise more than it does. That last one came from the approved proof and needs a real phone to judge.

### Tools added

| Tool | Gap it fills |
|---|---|
| Astro 7.5.2 | Site framework (spec, stage 4a). |
| @astrojs/react 7.1.10, React 19.3.1 | React Bits components are React; used only for those two islands. |
| React Bits: VariableProximity, Magnet (source copied in, not a package) | Spec, stage 4a: at most three effects, restyled and credited. Chosen because neither needs another library (DecryptedText was ruled out: it pulls in the motion library) and both answer the pointer like the hero's wind. |
| GSAP, Lenis, Three.js, Fontsource Unbounded and Geist Mono (same versions as `design/`) | Now at the root for the real site. |
| @playwright/test 1.66.0 | Checks 1, 4 and 5 as Playwright tests (spec wording). Same version as `capture/`, so it reuses the installed Chromium. |
| Lighthouse 13.8.0, chrome-launcher 1.2.3 | Check 3. |

### Problems and fixes

- `astro preview` in Astro 7 refuses to start while another preview server runs (one was open in the browser pane), so Playwright's own server failed. Astro's programmatic `preview()` has no such lock: `scripts/preview.mjs` uses it, and so does `npm run check`.
- The token scan first flagged `new THREE.Color(h)` as a colour function; colour functions preceded by a dot are now skipped (number and string arguments to `Color` are still caught by their own rules).
- Node warned that spawning `npx` through the shell with an argument list is unsafe; the check runner passes one command string instead.
- Adding the pointer hint after the 3D was ready moved the intro up (layout shift 0.02). An invisible copy now holds its space: shift 0.
- The Context7, frontend-design and GSAP skill plugins did not load: the session started in the parent folder again. Library details were checked from the packages themselves (`npm view`, type files).

### Checkpoint

The owner approved Home as version 1 on 16 December 2026, reviewed locally: "better than 90% of websites out there on their homepage", and "super snappy" on refresh. Note for later: the owner thinks it could have more wow factor and show off a little more. Not a change for version 1.

Phone: the owner opened the dev server on their own phone over the home network (`npm run dev -- --host --force`; `--force` because Astro 7 allows one dev server at a time and a local-only one was already running). Verdict: "pretty damn good", with likely small imperfections on phones to look at later. No specific fault was named.

Logo: the owner keeps the current outline for now ("I don't have any qualms with it"). The candidates stay in `design/logo/compare.html`. This closes the open item from stage 3b, so the Home recordings use the outline.

Open items raised at the checkpoint (run with `npm run build` then `npm run preview`, or `npm run dev`):

- The logo: keep the outline, or switch to one of `design/logo/compare.html`'s candidates. Decide before the Home recordings.
- Try the touch hint on a real phone.
- The Home recordings (`capture.mjs`, into `footage/stage-4a/`) are made only after approval.

### Footage

Recorded after approval, from the approved build (commit 5c67838), served by `astro preview`. Run from `capture/`: `node capture.mjs http://127.0.0.1:4322/ 4a --name home`, 4 min 8 s. In `footage/stage-4a/`:

- `home_scroll_desktop_2560x1440.mp4`: 13.8 s, 828 frames, H.264, 60 fps, 15.8 MB.
- `home_scroll_phone_1080x1920.mp4`: 15.8 s, 949 frames, H.264, 60 fps, 8.3 MB.
- Full-page screenshots at 2560×1440, 1920×1080 and 390×844.
- `compare/`: the reference comparison shots and side-by-side sheets from before approval.

Frames pulled from across both recordings show every scene in order: the glass kestrel, the before panel, the re-formed bird, the five tools, and the closing band. These are the Home recordings the Projects window uses in stage 4b.

The owner's decision on content: Home's copy is a working draft and will be rewritten later, and it does not matter that these recordings show today's wording. A copy change alone is no reason to record Home again.

## Stage 4b: The real build, About and Projects (16 December 2026)

### Home recordings confirmed

`git diff --stat 5c67838 HEAD -- src public astro.config.mjs package.json` printed nothing, and nothing under `src/` was uncommitted: Home is exactly the build the owner approved at 4a. The 4a recordings stand and were not made again.

### Built

- **Projects**, `src/pages/projects.astro`. One entry, in the spec's order:
  - **Project window**: two browser-style panes side by side, "Before" (the stage 2 recording) and "After" (the 4a Home recording). Screens up to 760 px wide get the 1080×1920 recordings in tall panes; wider screens get the 2560×1440 ones. As the window scrolls in, the panes start turned towards each other and straighten (scrubbed). The clips load only after the page has loaded and the window is on screen, play muted and looped while visible, and pause off screen. A Pause/Play button controls both. With reduced motion they wait for Play; the poster (each clip's first frame) shows until then.
  - **Write-up**: `src/writeups/this-website.md`, drafted from this log, in the owner's voice, for the owner to edit. Beside it a contents list that follows the reading and a thin line that fills as you read.
  - **Credits**: 24 tools in five groups (building, look and motion, checks, recording, hosting), each linked.
- **About**, `src/pages/about.astro`. Opens with the spec's line as the heading, then "I'm Luke", how the work is done (three points), why a kestrel, and links to project one and GitHub. No employer details. The large outline mark is held beside the text and draws itself line by line as the page scrolls, its ember band last; on phones it comes after the text. With reduced motion it is simply drawn.
- **Shared**: `src/styles/inner.css` (a darker fixed sky than Home's, so long text never sits on haze; page heading; long-form text), `src/scripts/page.js` (the same one entrance as Home: the logo draws, the heading settles; and scrubbed rises).
- **Web copies of the recordings**, `scripts/build-captures.mjs` (`npm run captures`): from `footage/stage-2/` and `footage/stage-4a/` into `src/assets/captures/`. Desktop 1600×900, phone 540×960, 60 fps, each as VP9 WebM and H.264 MP4 plus a WebP poster. 1.4 to 4.0 MB a clip. Browsers that play WebM get it, the rest get MP4.

### Problems and fixes

- **Playwright's Chromium cannot play H.264.** Added the WebM copies; the page picks by `canPlayType`.
- **Recording a video on a paused clock.** The capture script pauses the page clock, but a playing video runs on real time and would race ahead in the recording. With `?capture` in the address, the page steps each clip to the page clock every frame instead of playing it. The capture of Projects uses that address.
- **Check 1 failed on the first full run**: dozens of "request failed (net::ERR_ABORTED)" for the clips. At first the stepping ran whenever the browser was automated. Every seek makes Chromium cancel and restart its media read, and the check counts each cancel as a failure. Loading the clip whole first (as a blob) did not help: the cancels still happen in memory. A test page measured four ways over 6 s: normal playback from the address 0 failures, from a blob 0; seeking 30 times a second 4 from the address, 14 from a blob. So visitors never hit it, and the check now plays the clips the way a visitor's browser does. Stepping is only used with `?capture`, which only the capture script passes. The check itself was not changed.
- **Text already on screen at load stayed hidden until a scroll.** The scrubbed rise clamped both its start and end to the page's scroll range, so both became 0 for anything already on screen. Only the end is clamped now.
- **About on phones**: the mark sat behind the headline and crossed the letters. It now follows the text.
- **Projects' first screen at 1920×1080** showed only the top of the window. The heading is now in two columns (title left, intro and facts right), so most of the window is on the first screen.

### Spec review

The review subagent from SPEC.md found two gaps, both fixed:

- The credits missed tools that were used: chrome-launcher, Google Chrome (Lighthouse runs in it), @astrojs/react, and Python with Pillow, which did the contrast measuring the write-up describes. All added.
- The write-up's stage 2 section did not say that the Claude app's built-in design guidance shaped the one-prompt site, which this log says it must. Added.

Minor points it raised, left for the owner:

- Claims true only later. The write-up says the one-prompt site "stays online", and the credits say Cloudflare does hosting; both are true from stage 5. "Then edited by me" is true once the owner edits it.
- The site plays reduced copies of the recordings (1600×900 and 540×960), not the full 2560×1440 and 1080×1920 files. This fits "compressed for the web".

### Check results

Final `npm run check`, 16 December 2026, pages `/`, `/about/`, `/projects/`:

| Check | Result |
|---|---|
| 1a astro build | PASS, exit 0 |
| 2 tokens | PASS, 26 files, 0 problems |
| 1b console | PASS, 9 of 9 (3 pages at 3 viewports) |
| 4 reduced motion | PASS, 9 of 9 |
| 5 screen sizes | PASS, 30 of 30 (3 pages at 10 widths) |
| 3 Lighthouse | PASS, three cold runs per page, all performance 100 and accessibility 100. Largest paint 1.8 to 1.9 s (About 0.9 to 1.9 s), blocking time 0 to 10 ms, layout shift at most 0.019 (About) |

By hand in the browser pane (a normal browser, not automated): both clips play together, Pause stops both and Play restarts both from the top, and at phone size the 540×960 clips load.

### Tools added

None. ffmpeg-static (from stage 1, in `capture/`) makes the web copies.

### Footage

Whole site, from the final build served by `astro preview`. Run from `capture/`: `node capture.mjs http://127.0.0.1:4322/ 4b --name home`, the same for `/about/` with `--name about`, and `"http://127.0.0.1:4322/projects/?capture"` with `--name projects` (so the window's clips follow the recording clock). In `footage/stage-4b/`:

| Page | Desktop 2560×1440 | Phone 1080×1920 | Time to run |
|---|---|---|---|
| Home | 13.8 s, 828 frames, 16 MB | 15.8 s, 949 frames, 7.9 MB | 4 min 36 s |
| About | 4.1 s, 246 frames, 1.7 MB | 6.4 s, 386 frames, 2.5 MB | 1 min 11 s |
| Projects | 11.0 s, 657 frames, 8.3 MB | 22.0 s, 1,320 frames, 17 MB | 3 min 59 s |

Plus full-page screenshots of each page at 2560×1440, 1920×1080 and 390×844. Frames from the Projects recording show both clips moving inside the window. Home is unchanged since 4a, so its recordings match the 4a ones (same frame counts).

### For the owner at the checkpoint

- Check 6: the whole site, locally (`npm run build` then `npm run preview`).
- Edit the write-up (`src/writeups/this-website.md`). It is in your voice; change anything that does not sound like you.
- Confirm "Luke" as the first name on About (the spec says to ask at this stage), and the About copy, especially "Claude writes, I judge".

### Checkpoint

The owner approved the whole site as version 1 on 16 December 2026, reviewed in the Claude app's browser pane. That pane showed the real build: the site-preview entry runs `astro preview`, which serves `dist/` from `astro build`. Verdict: "what I saw in the browser for version 1 looks fine. There's nothing that wouldn't pass it." Future work is building on it and improving it, not fixing it.

- First name: "Luke", as shown on About, which the owner reviewed.
- Write-up: kept as drafted for now. Its line "then edited by me" was removed, because no edit has happened yet. Add it back if the owner edits the write-up.

## Stage 5: Deploy (17 December 2026)

### Built

- **One Cloudflare Worker, `kestrel-labs-site`**, serves all three addresses from the static build (`wrangler.jsonc`, `worker/index.js`):

  | Address | What it serves |
  |---|---|
  | `https://kestrel-labs.co.uk` | the site (`dist/`) |
  | `https://www.kestrel-labs.co.uk` | 301 to the same path and query on `kestrel-labs.co.uk` |
  | `https://before.kestrel-labs.co.uk` | the stage 2 site, `before/index.html` byte for byte; any other path is a 404, as in stage 2 |
  | any `http://` address | 301 to `https://`, `www` straight to the main address |

  The stage 2 copy lives at `dist/_before/` in the deploy and is a 404 on the main address. The three custom domains are declared in `wrangler.jsonc`, so Cloudflare created their DNS records and certificates on the first deploy; the zone had no records for them before.
- **Deploy build**, `npm run build:deploy` (Wrangler runs it before every deploy): `astro build`, then `scripts/add-before.mjs` copies `before/index.html` into `dist/_before/` and refuses to if its SHA-256 is not the one recorded in stage 2, then the Worker's routing tests (`worker/index.test.mjs`, 8 tests, `npm run test:worker`). A failure anywhere stops the deploy. `.gitattributes` already keeps `before/` out of line-ending conversion, so Cloudflare's Linux checkout gets the same bytes.
- **Worker runs kept to about one per page view.** The Worker runs first for page requests, because only it can tell the hosts apart, but not for `/_astro/*` (every script, font and video Astro builds, all with a content hash in the name) or the favicon. Those come straight from the asset server, which is free and unlimited; Worker runs count against the free plan's 100,000 a day. `public/_headers` gives `/_astro/*` a one-year immutable cache. Side effect, harmless: those hashed files also answer on the `www` and `before` hosts.
- **Web Analytics**: the owner turned on Cloudflare Web Analytics for the zone with automatic setup, so Cloudflare adds its snippet to pages as they are served; nothing was added to the site's source, and local checks are unaffected. On `before.` the Worker sends `Cache-Control: no-transform`, which stops the injection: the stage 2 site is served unchanged and is not counted. Remove that header if the owner wants its visits counted.
- **`npm run check:live`**, `scripts/check-live.mjs`: the stage 5 evidence as a repeatable check against the live site. Each page byte for byte against a local build of the same commit, `before.` against the stage 2 hash, five redirect cases, and in a real browser, the analytics report on each page (judged while the page is still open), none on `before.`, and no console errors.
- **Cloudflare's Claude Code plugin** (`cloudflare@cloudflare`, from the `cloudflare/skills` marketplace), project scope, as the spec lists for stage 5. Its `wrangler`, `cf-cli`, `frameworks-on-cloudflare` and `workers-best-practices` skills were read for this stage. Its MCP server needs the owner's OAuth and was not connected; nothing in this stage needed Cloudflare API access from Claude.

### The owner's steps

Done by the owner in their own browser; no password or token passed through the session. Workers & Pages, Create application, import from GitHub: Cloudflare's GitHub app installed on `Kestrel-Labs-UK` for `kestrel-labs-site` only, Worker name `kestrel-labs-site`, build command empty (Wrangler runs `build.command`), deploy command `npx wrangler deploy`, production branch `main`. Then Web Analytics, add site, `kestrel-labs.co.uk`, automatic setup. The first deploy ran when the repo was connected, from commit 6c9e6a1.

### Why Wrangler and not `cf`

Cloudflare's plugin recommends its new `cf` CLI (1.0) over Wrangler for projects with no Cloudflare config. Not used: Workers Builds' documentation only gives Wrangler deploy commands, Cloudflare's Astro guide deploys a static Astro site with `wrangler.jsonc`, and `cloudflare.config.ts` has no assets directory, so a Worker script in front of a prebuilt `dist/` is not expressible without moving the build to Vite's plugin.

### Not taken from the best-practice skill

It says to turn on Workers Logs and Traces for production. Not done: they record every visitor's request, and the spec allows Web Analytics and no other tracking. Turn them on briefly if a production fault ever needs them.

### Checks

Local, before the first push (`node --test worker/`, `wrangler deploy --dry-run`, `wrangler dev` with the real assets): every host and path above behaves as listed. `wrangler dev` rewrites request URLs to the first route's host over http, so each host was tested with `--local-protocol https --local-upstream <host>`.

`npm run check` on the final code (after the Worker-runs fix): PASS. Build exit 0; tokens 26 files, 0 problems; console 9 of 9; reduced motion 9 of 9; screen sizes 30 of 30; Lighthouse three cold runs per page, all performance 100 and accessibility 100. Log: `footage/stage-5/stage5-final-check.log`.

Live, against commit 6c9e6a1 (`npm run check:live`, all 13 rows PASS):

| Check | Result |
|---|---|
| `/`, `/about/`, `/projects/` | 200, byte for byte the same as a local `astro build` of the same commit, so Cloudflare's Linux build matches Windows |
| `before.kestrel-labs.co.uk` | 200, 26,511 bytes, SHA-256 `8bfb6441f85a…`, the stage 2 hash |
| `https://www.` `/` and `/projects/?from=check`, `http://www.` `/about/`, `http://` main, `http://before.` | each one 301 to the right `https://` address |
| Analytics on each main page | beacon script from `static.cloudflareinsights.com`, then `POST https://kestrel-labs.co.uk/cdn-cgi/rum` 204 |
| Analytics on `before.` | no requests |
| Console errors | none on any page |

The spec review subagent separately measured the report firing about 10 ms after `load`, no cookies or local storage, and the same `before.` bytes under desktop Chrome and iPhone Safari user agents.

**Check 3 live**, Lighthouse 13.8.0, default mobile settings, installed Chrome, three cold runs per page (`node scripts/lighthouse.mjs https://kestrel-labs.co.uk/`):

| Page | Performance | Accessibility | First paint | Largest paint | Blocking | Layout shift |
|---|---|---|---|---|---|---|
| `/` | 99, 99, 99 | 100 ×3 | 0.9 s | 2.2 s | 0 ms | 0 to 0.002 |
| `/about/` | 100 ×3 | 100 ×3 | 0.9 s | 0.9 s | 0 ms | 0.019 to 0.024 |
| `/projects/` | 100 ×3 | 100 ×3 | 0.9 s | 1.7 to 1.8 s | 0 ms | 0 |

Home's largest paint is 2.2 s live against 1.8 s locally: the real network. Lighthouse's final screenshot shows the glass kestrel drawn. Reports in `footage/stage-5/lighthouse-live/`.

### Spec review

The review subagent from SPEC.md found no gaps in what is due at stage 5. It confirmed the Linux build path (lockfile has the linux-x64 builds of every native package; `.node-version` 24 meets Astro's minimum; only esbuild and workerd have install scripts, and neither is needed for the build) and that the first deploy ran the whole build command, tests included. It raised:

- **Risk, fixed:** the Worker first ran on every request (`run_worker_first: true`), about 10 to 17 runs per page view, so the free plan's daily limit would be reached at roughly 6,000 to 7,000 page views a day, after which Cloudflare shows an error instead of the site. Plausible on the day the video goes out. Now about one run per page view (see Built).
- **Fixed:** `check:live` closed the page before judging the analytics report, so a report sent only on leaving would have passed.
- **Left:** unknown paths on the main site get an empty 404 with no page. The spec asks for no 404 page.

### Footage

`footage/stage-5/`, captured from the live site (commit 6c9e6a1). Run from `capture/`: `node capture.mjs https://kestrel-labs.co.uk/ 5 --name home`, the same for `/about/` (`about`), `"https://kestrel-labs.co.uk/projects/?capture"` (`projects`) and `https://before.kestrel-labs.co.uk/` (`before-live`).

| Page | Desktop 2560×1440 | Phone 1080×1920 | Time to run |
|---|---|---|---|
| Home | 13.8 s, 15 MB | 15.8 s, 8.0 MB | 4 min 9 s |
| About | 4.1 s, 1.7 MB | 6.4 s, 2.5 MB | 1 min 6 s |
| Projects | 10.9 s, 8.4 MB | 22.0 s, 17 MB | 3 min 38 s |
| Before (live) | 6.7 s, 2.6 MB | 20.7 s, 6.4 MB | 3 min 45 s |

Plus full-page screenshots of each at 2560×1440, 1920×1080 and 390×844, the live Lighthouse reports, and the check logs. Same lengths as the 4b and stage 2 recordings. Frames from the middle show the 3D running from the live host (the before panel shattering on Home, the clips moving in the Projects window).

### Tools added

| Tool | Gap it fills |
|---|---|
| Cloudflare's Claude Code plugin (project scope) | Spec, stage 5. Current Cloudflare guidance; its skills shaped the CLI choice and the Worker review. |
| Wrangler 4.175.0 (dev) | Builds and deploys the Worker and its assets; Workers Builds runs it on every push. Pinned so the build uses the version tested here. |
| Cloudflare Workers Builds (dashboard) | Deploy on every push to `main`, without a token stored in GitHub. |
| Cloudflare Web Analytics | Visitor counting (spec), no cookies. |

### Problems and fixes

- **The Worker would not start in `wrangler dev`**: "Incorrect type for map entry 'APEX'". workerd treats every named export of the main module as an entry point, so exported constants broke it. The dry run had not caught it. Constants are now module-private.
- **`wrangler dev` sent every request to https.** It rewrites the URL to the first route's host over http, so the Worker's http-to-https rule fired. Dev-only; tested per host with the flags above.
- **`npm run check` clears `check-results/`**, which deleted a log written there mid-run. Logs now go to `footage/stage-5/`.
- **`curl` showed no analytics snippet.** Cloudflare injects it only for browser requests; with a browser user agent the page is 15,911 bytes against 15,544, and the browser test confirms the report.
- **No GitHub status on 6c9e6a1.** That deploy came from connecting the repo, not from a push.

### Push-triggered deploy


Commit 0bce806 (the Worker-runs fix and this log) was pushed to `main` at 00:51:18 UTC with nothing done in the dashboard. Cloudflare's GitHub app posted its check run on the commit:

| Field | Value |
|---|---|
| Name | Workers Builds: kestrel-labs-site |
| App | Cloudflare Workers and Pages |
| Commit | 0bce806eeb731766024a2657c4bb3929bbc114dc |
| Started, finished | 00:51:48, 00:52:41 UTC |
| Result | completed, success |
| Build ID | 688de1d3-556f-4968-946c-3330ba9d7b85 |

The new version was live by 00:52:42: `before.kestrel-labs.co.uk/_astro/…` changed from 404 (old Worker) to 200 (new routing), and `/_astro/*` on the main address now carries the one-year cache header from `_headers`. `npm run check:live` against 0bce806: 13 of 13 PASS.

Check 3 again on the live 0bce806, three cold runs per page: `/` 99, 99, 99; `/about/` and `/projects/` 100 ×3; accessibility 100 on every run. Largest paint 2.2 s, 0.9 s and 1.5 to 1.8 s. Reports in `footage/stage-5/lighthouse-live-0bce806/`.

### For the owner at the checkpoint

- Open `https://kestrel-labs.co.uk` on your own phone, including Projects (the clips) and `https://before.kestrel-labs.co.uk`, and sign off.
- Moving the Cloudflare login from your personal Google account to the business one: add the business login as a member, then create a new build token under it before removing the personal login, because the Workers Builds token belongs to the login that connected the repo (community reports say builds fail once that login is gone). Push any commit afterwards to confirm deploys still run.
- Open items: the empty 404 on unknown paths; whether `before.` visits should be counted.

## Stage 5b: Revision, choose the text treatment (17 December 2026)

The owner reviewed the live site and added stages 5b and 5c to SPEC.md (one bounded revision, at most two rounds). The owner's SPEC edit was committed as the first commit on the branch. Nothing in this log records the stage 5 checkpoint sign-off; the SPEC revision says the owner reviewed the live site.

### Built

- **Branch `revision-1`**, from `main` at d98364f. Nothing pushed.
- **"Before" screenshots**, `footage/stage-5b/before/`: Home, About and Projects at 2560×1440, 1920×1080 and 390×844, full page, from a local build of `main` (the live site is byte for byte the same build, shown in stage 5; capturing locally keeps test visits out of the analytics). Like every earlier full-page capture they catch scrubbed text part-way through its rise and the fixed sky only behind the first screen, so `footage/stage-5b/before-reduced/` adds the same nine with reduced motion, where every text is at rest. Stage 5c's "after" set should be taken both ways.
- **Three text treatments**, `design/treatments/` (see its README for every value), plus the current site unchanged for comparison. Each page is the same two screens, copied from the built site: About's "How I work" and stage 3b of the Projects write-up. A page loads the site's real stylesheets from `src/styles/`, a shared frame that lays the two pieces out as two screens, then its own `treatment.css`, which starts with its choices as tokens. View with `node serve.mjs` in `design/`, at `http://localhost:5180/treatments/`.

  | | A: Instrument Sans | B: Newsreader | C: Geist Mono, tuned |
  |---|---|---|---|
  | Paragraphs | proportional sans, 16 to 20.8 px, frost-dim | serif with optical sizes, 18 to 23.8 px, frost; first paragraph after a heading 1.12 times larger | monospace kept, lighter (370), 14 to 18 px, frost-dim, line height 1.75 |
  | Headings | Unbounded 560, frost | Unbounded 520, frost | Unbounded 600, frost |
  | Ember | step numbers (small, monospace), key figures, the current number in the contents | step numbers (large, light Unbounded), key figures, the current number in the contents | step numbers (heading size, monospace), key figures, the current item in the contents |

  All three keep monospace for small labels (navigation, contents, labels, footer, buttons, code), raise the write-up's stage headings to 22 to 24 px on phones (they were 16 px, no bigger than the paragraphs), and step the "How I work" titles up to 18 to 27 px. No new colours; haze is not used for text (2.95:1 on dusk).
- **Capture script**: stages 5b and 5c; `--into <subfolder>`; `--shots-only` (the three screenshots, no recordings); `--reduced` (with `--shots-only`, screenshots with reduced motion).
- **`design/serve.mjs`**: a read-only `/site/styles/` route to `src/styles/`, pointing each bare package `@import` at `design/node_modules/`, so the treatments use the live site CSS rather than a copy.

### Checks

- `src/` is unchanged on this branch (`git diff main -- src public astro.config.mjs` is empty), so `npm run check` results from stage 5 stand; check 2 does not scan `design/`. The treatment CSS still takes every colour and font from tokens.
- Every treatment page at 2560×1440, 1920×1080 and 390×844: no console errors, no failed requests, no sideways overflow, and the intended fonts loaded (computed styles read back: for example B's paragraphs "Newsreader Variable" 20.6 px at 1920).
- **Check 3 on each page**, Lighthouse 13.8.0 with default mobile settings, installed Chrome, three cold runs each (`runLighthouse` from `scripts/lighthouse.mjs`, against `node serve.mjs`):

  | Page | Performance | Accessibility | Layout shift |
  |---|---|---|---|
  | current | 100 ×3 | 100 ×3 | 0 |
  | A: Instrument Sans | 100 ×3 | 100 ×3 | 0.017 |
  | B: Newsreader | 100 ×3 | 100 ×3 | 0 |
  | C: Geist Mono, tuned | 100 ×3 | 100 ×3 | 0 |

  Reports and log in `footage/stage-5b/lighthouse/`. A's small shift is Instrument Sans swapping in after first paint; if A is chosen, preload its latin file in 5c. Lighthouse cannot measure text over the sky's gradient, so contrast was worked out from the tokens: on night to dusk, frost 16.2 to 10.1, frost-dim 9.3 to 5.8, ember 11.2 to 7.0. All pass AA for body text.

### Problems and fixes

- **The measure.** The write-up's column was `64ch`, which suits monospace. With a proportional face a `ch` holds more letters, and A and B ran to about 100 to 110 characters a line. A and B now set it in `em` (34em and 31em, about 70 to 75 characters).
- **Stage headings on phones** were 16 px (`--text-h2` at its 26 px floor × 0.62), smaller than B's 20 px paragraphs. Each treatment has a `--text-h2-prose` with a 22 to 24 px floor.
- **Key figures** have no markup in the write-up. On the treatment pages they are wrapped in `<span class="fig">`, with the words unchanged. If a treatment that colours them is chosen, stage 5c needs a way to mark them in the Markdown without changing its words.
- Node would not import Playwright from a Windows path (`C:/...`) in a scratch script; it needs a `file:///` URL.

### Tools added

| Tool | Gap it fills |
|---|---|
| Fontsource Newsreader 5.3.1 (in `design/`, SIL OFL) | B's paragraph font: a serif made for reading on screens, with optical sizes. Served from the site itself. |
| Fontsource Instrument Sans (already in `design/` from stage 3a, SIL OFL) | A's paragraph font. |

Nothing was added to the site itself. The chosen font moves to the root `package.json` in stage 5c.

### Footage

`footage/stage-5b/`. Run from `capture/`, with `node serve.mjs` running in `design/`: `node capture.mjs http://localhost:5180/treatments/<name>/ 5b --name treatment-<name>`, about 70 s each.

| Page | Desktop 2560×1440 | Phone 1080×1920 |
|---|---|---|
| current | 4.1 s, 1.4 MB | 6.9 s, 2.9 MB |
| A: Instrument Sans | 4.1 s, 1.3 MB | 7.0 s, 2.9 MB |
| B: Newsreader | 4.2 s, 1.8 MB | 7.7 s, 3.3 MB |
| C: Geist Mono, tuned | 4.1 s, 1.4 MB | 7.4 s, 3.0 MB |

Plus full-page screenshots of each at 2560×1440, 1920×1080 and 390×844; `before/` and `before-reduced/` (above); `lighthouse/`; and `compare/`, labelled sheets of all four side by side for each screen at each viewport (`about_1920.png`, `writeup_390.png` and so on), with the single screenshots in `compare/raw/`.

### Checkpoint

The owner chose **treatment A, Instrument Sans** (17 December 2026), with two comments:

- **Too much empty space**: "all that blue space", and "way too much blue space on the left between" the write-up's contents list and its text.
- **The kestrel no longer moves**: "the kestrel doesn't do anything anymore ... there's no effects on there", against a site that is "supposed to be more interesting".

What was done, within stage 5b's scope (text only):

- **A revised: larger text.** Paragraphs 17 to 23.2 px (were 16 to 20.8), stage headings 24 to 60 px, "How I work" titles 19 to 32 px, the contents list 13 to 19 px (was the small-label size). The measure stays 34em, so lines keep about 70 to 75 characters while the text block grows wider. Sheets: `footage/stage-5b/compare/a-revised_*.png`, first round against revised; the first-round single screenshots are kept in `compare/raw-first-round/`.
- **The kestrel.** The live About page still draws its kestrel on scroll. The first-round treatment pages had no scripts, so it sat there drawn. They now run the site's own scroll scripts (`design/treatments/shared/motion.js`, using `site.js` and `page.js` from `src/scripts/` through a new read-only `/site/scripts/` route in `design/serve.mjs`). Measured at 1920×1080 on every treatment page: 49% drawn on arrival, 85% after 400 px, 100% as the write-up arrives; no console errors or warnings. Because these pages are two screens long, the draw ends as the write-up arrives rather than at the foot of the page.
- **Check 3 again**, all four pages (all now run the motion), three cold runs each: performance 100 and accessibility 100 on every run, layout shift 0 on every run (A's 0.017 is gone). Reports in `footage/stage-5b/lighthouse-revised/`.
- **Revised A captured**: `node capture.mjs http://localhost:5180/treatments/a-instrument/ 5b --name treatment-a-instrument-revised`. Desktop 4.1 s, 248 frames, 1.5 MB; phone 7.4 s, 446 frames, 3.1 MB; screenshots at the three viewports. Frames from the desktop recording show the kestrel half drawn, then completing as the page scrolls.

What waits, and why:

- **About's empty space and a kestrel that does more** are stage 5c item 3: "How I work" becomes full width, with large step numbers, each step arriving as the kestrel draws.
- **The write-up's empty space** is layout (contents in columns 1 to 3, column 4 empty, text from column 5 at a reading measure), which no text treatment can close. It is not one of stage 5c's five items, so it is in `notes/later.md`; moving it into the revision needs the owner's yes to a SPEC.md change. Item 4's per-stage images will fill some of the column.
- **More effects in general**: `notes/later.md`.

For stage 5c: preload Instrument Sans's latin file if a font-swap shift shows; move the font package from `design/` to the root; mark key figures in the write-up without changing its words.

### Spec change after the checkpoint

The owner then asked for more than stage 5c's five items covered: the empty space beside the write-up "needs to move", and the inner pages need "a bit more wow factor than just the kestrel moving a little bit". They said yes to a SPEC.md change, and to nothing else changing. Two items were added to stage 5c, and its counts went from five to seven:

- **Item 6, Projects, the space beside the write-up**: at desktop widths a panel in the left columns holds the contents list and the current stage's image (from item 4), changing as each stage is reached; no empty column between it and the text. Phones keep the images in the text.
- **Item 7, more visual interest**: one signature moment per page from the site's own pieces, no new 3D and no new sections, each with a still version and within check 3. Projects: the stage image breaks into shards cut along the kestrel's facets and the next assembles, echoing Home. About: as the three steps arrive, the kestrel's 13 facets fill in with their solid shades.

The two designs in item 7 are Claude's proposal for the owner's "more wow". The owner can change them before stage 5c starts. `notes/later.md` notes both ideas as moved into the revision.

## Stage 5c: Revision, apply and fix (17 December 2026)

Round one: the seven items in SPEC.md, on `revision-1`, nothing pushed. Work paused once at the owner's request while they were using the PC, then resumed.

### Built

1. **Text treatment A** (Instrument Sans, as revised at the 5b checkpoint) is now in `src/styles/tokens.css` (copied to `design/tokens.css`) and `design/DESIGN.md`, and all three pages take it from the tokens:
   - New tokens: `--ink-heading`, `--ink-text`, `--ink-label`, `--ink-accent` (which palette colour each kind of text uses; no new colours), `--font-text` (Instrument Sans), `--font-label` (Geist Mono, the old `--font-body`, renamed because it now sets labels only), `--text-h2-prose`, `--text-h3`, `--text-body`, `--text-toc`, `--weight-heading` 560, `--weight-text` 400, `--leading-body` 1.6, `--measure` 34em.
   - Monospace stays on navigation, the contents list, labels, the footer, buttons and code. Ember marks step numbers, key figures and the current number in the contents.
   - Key figures in the write-up are wrapped in `<span class="fig">` in the Markdown. The words are unchanged.
   - The font is preloaded in `Base.astro`, as stage 5b planned, so it swaps in with no layout shift.
2. **Home, the prompt.** `Build a website for Kestrel Labs, a brand about building software with Claude Code` now sits large in the empty area above "It started as one prompt.", in the label font with an ember `>`. It types itself out as the scene scrolls in, with an ember caret, and a screen reader gets the whole sentence at once. On phones it sits under the panel. It is hidden only on phones shorter than 740 px with motion on, where it would touch the panel. Reduced motion shows it whole.
3. **About, "How I work"**, full width: the title, the kestrel across the middle columns, and three steps with ember step numbers in light Unbounded (`--text-step`, 56 to 168 px). With motion, the section pins for 3.4 screens. Each step rises in as its part of the outline draws: head and body, then wings, then tail. On phones the steps take turns in one place. Under reduced motion it is one still layout with the kestrel solid. "Why a kestrel" and "So far" now sit side by side below it. No new 3D and no new sections.
4. **Stage images**: six WebP files, 1600×900, made from each stage's own captures by `npm run stage-images` (`scripts/build-stage-images.mjs`), between 27 and 113 KB each. The build makes 640, 1024 and 1600 px versions of each. The plan and "What's next" have no captures, so the panel shows the kestrel for those. Each image has alt text and a caption.

   | Stage | Source |
   |---|---|
   | 1 | the OBS test recording at 6 s, cropped to the conversation (the Claude app's sidebar shows names of the owner's other projects) |
   | 2 | the top screen of the stage 2 "before" screenshot |
   | 3a | the three direction recordings at 0.8 s, centre strips side by side |
   | 3b | the rough Home recording at 5 s, mid-shatter |
   | 4a | the stage 4a Home recording at 10 s, the five tools |
   | 4b | the top of the stage 4b Projects screenshot |
5. **Projects headings: a fault, fixed.** At load at 1920×1080, the Credits heading, its five group headings and all 24 credit links had `visibility: hidden`. The scroll rises in `page.js` used GSAP's `autoAlpha`, which hides text until it has risen, and that removes it from the accessibility tree. A screen reader could not reach the credits. The same applied to About's last two sections and to Home's scene text, some of which stayed hidden even at the foot of the page. The rises now animate opacity only (`page.js`, `home.js`). After the fix, on all three pages, no text in `main` has `visibility: hidden` at load, and Projects' accessibility tree has all 16 headings and 26 links (`footage/stage-5c/item5-accessibility-tree.txt`). DESIGN.md now has the rule.
6. **The write-up panel.** At desktop widths (over 1100 px) the left six columns (seven from 1600 px) hold one sticky panel: the contents list, then the current stage's image filling the space below it at 16:9, with its caption. The text runs in the right columns with no empty column between. Phones and tablets have no panel: the images sit in the text under each stage heading.
7. **Signature moments.**
   - **Projects** (`src/scripts/shatter.js`, a 2D canvas loaded only when the write-up comes near): when the stage changes, the old image breaks into triangles cut along the kestrel's 13 facets, using Home's shard pairing (`src/scripts/kestrel/shards.js`, which now exports four helpers and is otherwise unchanged). The shards fly into the kestrel shape and the new image assembles from them, over `--dur-shatter` (1.1 s). With reduced motion the image swaps with no movement.
   - **About**: `Mark.astro` gains a `facets` option that draws the 13 facets under the outline in the four shades Home uses. Each part's facets fill as its step arrives, and by step 3 it is the solid kestrel.

### Checks

`npm run check` (full, three Lighthouse runs), final run after the spec review fix: **PASS**. Output: `footage/stage-5c/npm-run-check.txt`. The run before the fix also passed, with the same results apart from Home at 99, 100, 99 and a largest paint of 0.9 to 2.0 s.

| Check | Result |
|---|---|
| 1a build | exit 0 |
| 2 tokens | 27 files, 0 problems |
| 1b console | 9 of 9 |
| 4 reduced motion | 9 of 9 |
| 5 screen sizes | 30 of 30 |
| 3 `/` | performance 99 ×3; accessibility 100 ×3; largest paint 2.0 s; layout shift 0 |
| 3 `/about/` | performance 99 ×3; accessibility 100 ×3; largest paint 2.0 s; layout shift 0 |
| 3 `/projects/` | performance 99 ×3; accessibility 100 ×3; largest paint 2.1 s; layout shift 0 |

- **Largest paint is later than in stage 5** on About (0.9 s then, 2.0 s now) and Projects (1.7 to 1.8 s, now 2.1 s), still scoring 99:
  - About's title now runs the full width, so it is the largest element, and it fades in with the page entrance.
  - On Projects it is still the window's poster image, now loading alongside the stage images.
- **Layout shift on About** was 0.043 in the first version. The pinned layout was added by script after the first paint. A `js` class is now set in the head before paint, and the pinned layout is plain CSS under it.

Each page checked by eye at four or five sizes between 390×844 and 2560×1440 (About also at 1366×768 and 768×1024, Home and Projects at 1280×720 and 1024×768): no console errors, nothing wider than the screen.

### Problems and fixes

- About's kestrel drew larger than its grid area, with the tail over the steps. The SVG is now absolutely positioned inside a sized box.
- On phones the steps overlapped mid-swap. The previous step now leaves before the next arrives.
- The prompt's caret wrapped to a line of its own on phones. It is now drawn on the last letter.
- The prompt was still typing at the moment the scene settles. Typing now ends earlier in the scroll.
- The first 3a image, from full-page screenshots, had no 3D in it (the canvas does not render in a full-page capture). It now uses frames from the recordings. The 3b and 4a frame times were moved to where the shatter and the five tools show.
- The image script had the night colour written in as a hex value. It now reads it from `tokens.css`.
- The panel caption was a `<p>`, which check 4 would count as hidden text when the panel is hidden on phones. It is now a `div`, and the panel is `aria-hidden` because the same images and captions are in the text.

### Tools added

| Tool | Gap it fills |
|---|---|
| `@fontsource-variable/instrument-sans` 5.3.1 (root `package.json`, SIL OFL) | the paragraph font chosen in 5b, served from the site |
| `scripts/build-stage-images.mjs` (`npm run stage-images`) | makes the six stage images from existing footage with the capture kit's ffmpeg, so they can be rebuilt |

### Footage

`footage/stage-5c/`:
- `after/` and `after-reduced/`: the nine full-page shots, matching stage 5b's `before/` and `before-reduced/`, made with `node capture.mjs http://127.0.0.1:4329/<page> 5c --name <page> --into after --shots-only [--reduced]`.
- `moments/`: the pinned and scrubbed scenes mid-scroll at 1920×1080 (motion and reduced) and 390×844. They show the prompt typing, About's steps one to three and the solid kestrel, the panel at every stage, and one frame 0.42 s into a shatter.
- `compare/`: one before/after sheet per item. The before side is cut from stage 5b's reduced-motion pages, where all text is at rest.

### Spec review

The subagent ran SPEC.md's prompt for 5c, read-only, with no builds. Its verdict: items 1, 2, 3, 5, 6 and 7 are implemented, and checks 1 to 5 pass. It found one gap, under item 4.

- **Item 4, alt text at desktop** (fixed). Above 1100 px the in-text figures, which carry the alt text, were `display: none`, and the panel image is `aria-hidden` with empty alt. So at desktop widths a screen reader got none of the six images. Check 4 does not test images, which is why the check still passed.
  - At desktop the in-text figures are now visually hidden in the `.sr-only` way, so they stay in the accessibility tree. Their `sizes` above 1100 px asks for the 1600 px file, the one the panel already loads, so nothing downloads twice.
  - Measured after the fix at 1920×1080, 1280×720 and 390×844: six named images in the tree, six image files fetched, nothing wider than the screen.
  - `npm run check` was rerun after the fix (above).
- **Item 7, Projects, for the owner to judge.** The image breaks on Home's jittered triangle grid, and each shard lands as a piece of one of the 13 facets. That matches the design in DESIGN.md and the proposal at the 5b checkpoint, but the break-up itself is not facet-shaped. If the owner reads "cut along the kestrel's facets" literally, this is a round-two change.
- **Not due yet**: the live scores, the new `design/reference/` screenshots, the Home recording and the Projects window update, and the merge and deploy. All come after the owner's approval.

### For the owner at the checkpoint

Review locally: `npm run build`, then `npm run preview`. Look at Home's second scene, About's "How I work", and the Projects write-up at desktop and phone widths, with and without reduced motion. Changes asked for now are round two.

### Checkpoint

The owner approved stage 5c at round one (17 December 2026), with no round two. They called it "significantly better as a final project for the video". They will keep improving the site over time, outside this project: for the video, this is the end point.

### After approval

- **Frozen reference saved again**, `design/reference/`: 81 screenshots, WebP at quality 90, 9.1 MB, taken with `capture/scene-shots.mjs` from the approved build at 2560×1440, 1920×1080 and 390×844. They replace the stage 3b set, which is still in git history.
  - Home: the same moments as stage 3b (0, 1.4, 2.3, 3.4, 5.6 and 7 screens, plus 0, 1.2, 2.4 and 3.6 with reduced motion).
  - About: 0, 1, 1.8, 2.6, 3 and 3.8 screens (the three steps and the solid kestrel), plus three with reduced motion.
  - Projects: the top, then the plan, stage 1, stage 3b and "What's next" at each viewport's own positions, plus three with reduced motion.
  - Files are named `<page>_<viewport>_at-<screens>[_reduced].webp`. No console errors and nothing wider than the screen in any shot.
- **Home recorded**: `node capture.mjs http://127.0.0.1:4329/ 5c --name home`. Desktop 2560×1440, 834 frames, 13.9 s; phone 1080×1920, 945 frames, 15.7 s; plus the three screenshots, in `footage/stage-5c/`.
- **Projects window updated**: `scripts/build-captures.mjs` now reads Home from `footage/stage-5c/`, and `npm run captures` re-encoded the web copies. Home desktop is now 4.1 MB WebM and 2.4 MB MP4; Home phone is 1.9 MB WebM and 1.3 MB MP4. The window's note now reads "as approved at stage 5c". The write-up's sentence "The Home recording shows the version I approved at the end of stage 4a" would no longer be true, so "4a" is now "5c". That is the one change to the write-up's words.
- **`npm run check` on the final code**: PASS. Build, tokens (27 files), console 9 of 9, reduced motion 9 of 9, screen sizes 30 of 30. Lighthouse performance 99 to 100 and accessibility 100 on all nine runs; layout shift 0 to 0.018. Output: `footage/stage-5c/npm-run-check-final.txt`.

### Merge and deploy

- `revision-1` fast-forwarded into `main` (d98364f to 3612e69, 8 commits) and pushed at the owner's say-so. Cloudflare's check run on 3612e69: "Workers Builds: kestrel-labs-site", started 15:25:52, finished 15:26:34 UTC, completed, success, build ID 2e8ff7e1-1ebf-4b47-824b-f6ef80035092.
- `npm run check:live`:
  - **First run, about a minute after the build: 11 of 13.** Home and About each logged 404s, the first naming `_astro/kestrel.BOYOtR-g.js`. That is the old build's file name (the new one is `kestrel.B_WMz7vV.js`), so that test's browser was briefly served the old page, which asked for files the new deploy had replaced.
  - **Two runs straight after: 13 of 13 PASS.** The three pages are byte for byte the same as `dist/`, `before.` keeps the stage 2 hash, the redirects hold, and the analytics report fires on each main page and not on `before.`.
  - If a visitor had the old page open across a deploy, its next lazy-loaded file would 404. That is how every deploy behaves; it is not new in 5c.
- **Check 3 live**, Lighthouse, default mobile settings, three cold runs per page against `https://kestrel-labs.co.uk/`:

  | Page | Performance | Accessibility | Largest paint | Layout shift |
  |---|---|---|---|---|
  | `/` | 100 ×3 | 100 ×3 | 1.0 s | 0 to 0.006 |
  | `/about/` | 100 ×3 | 100 ×3 | 1.0 s | 0.018 |
  | `/projects/` | 100 ×3 | 100 ×3 | 1.6 to 1.7 s | 0 |

  Reports in `footage/stage-5c/lighthouse-live/`. Stage 5c is complete; next is stage 6, the video spec.
