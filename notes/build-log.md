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
