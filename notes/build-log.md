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
