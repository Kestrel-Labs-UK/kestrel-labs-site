// One image per stage for the Projects write-up (SPEC.md, stage 5c item 4), each
// taken from that stage's own captures in footage/ and compressed into
// src/assets/captures/ (the site never reads from footage/). All are 16:9 WebP at
// 1600x900; Astro makes the smaller sizes the page serves.
//
//   npm run stage-images
//
// Stage 1's frame is cropped to the conversation only: the Claude app's sidebar in
// that recording lists the owner's other, unrelated projects.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "capture", "package.json"));
const ffmpeg = require("ffmpeg-static");
const OUT = path.join(ROOT, "src", "assets", "captures");
mkdirSync(OUT, { recursive: true });

// The gaps between the three directions are night, read from the tokens file.
const night = readFileSync(path.join(ROOT, "src/styles/tokens.css"), "utf8").match(/--color-night:\s*#([0-9a-fA-F]{6})/)[1];
const SIZE = "1600:900";
const fit = `scale=${SIZE}:flags=lanczos`;
const IMAGES = [
  // A frame of the OBS test clip: Claude measuring that OBS does not change the voice.
  { name: "stage-1", inputs: [["-ss", "6", "-i", "footage/stage-1/obs-test_2026-12-16.mp4"]], filter: `[0:v]crop=1040:585:940:395,${fit}` },
  // The first screen of the one-prompt site.
  { name: "stage-2", inputs: [["-i", "footage/stage-2/before_screenshot_desktop_2560x1440.png"]], filter: `[0:v]crop=2560:1440:0:0,${fit}` },
  // The three directions side by side, A, B, C: a strip of each one's first screen,
  // from early in its scroll recording (the full-page screenshots miss the 3D), centred on its bird.
  {
    name: "stage-3a",
    inputs: ["a-exploded", "b-hover", "c-field"].map((d) => ["-ss", "0.8", "-i", `footage/stage-3a/direction-${d}_scroll_desktop_2560x1440.mp4`]),
    filter: [872, 536, 808].map((x, i) => `[${i}:v]scale=1600:900:flags=lanczos,crop=528:900:${x}:0[p${i}]`).join(";")
      + `;color=c=0x${night}:s=8x900[g0];color=c=0x${night}:s=8x900[g1];`
      + "[p0][g0][p1][g1][p2]hstack=inputs=5",
  },
  // The rough version mid-transformation: the before panel shattering.
  { name: "stage-3b", inputs: [["-ss", "5", "-i", "footage/stage-3b/home-rough_scroll_desktop_2560x1440.mp4"]], filter: `[0:v]${fit}` },
  // Home as approved at 4a: the kestrel's pieces, a tool named on each.
  { name: "stage-4a", inputs: [["-ss", "10", "-i", "footage/stage-4a/home_scroll_desktop_2560x1440.mp4"]], filter: `[0:v]${fit}` },
  // Projects as built at 4b: the window with the two recordings.
  { name: "stage-4b", inputs: [["-i", "footage/stage-4b/projects_screenshot_desktop_2560x1440.png"]], filter: `[0:v]crop=2560:1440:0:0,${fit}` },
];

const kb = (f) => `${Math.round(statSync(f).size / 1024)} KB`;
for (const img of IMAGES) {
  for (const inp of img.inputs) {
    const file = inp[inp.length - 1];
    if (!existsSync(path.join(ROOT, file))) throw new Error(`Missing ${file}: it is one of that stage's captures.`);
  }
  const out = path.join(OUT, `${img.name}.webp`);
  const args = ["-hide_banner", "-loglevel", "error", "-y", ...img.inputs.flat(), "-filter_complex", img.filter, "-frames:v", "1", "-c:v", "libwebp", "-quality", "80", out];
  const r = spawnSync(ffmpeg, args, { cwd: ROOT, stdio: "inherit" });
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${img.name}`);
  console.log(`${img.name}: ${kb(out)}`);
}
