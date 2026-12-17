// Web copies of the scroll-through recordings the Projects window plays (SPEC.md,
// "Capture": the site never reads from footage/). For each recording: an H.264
// MP4 sized for its place on the page, and a WebP poster from early in the clip.
//
//   npm run captures
//
// Sources (made by capture/capture.mjs):
//   footage/stage-2/before_scroll_{desktop_2560x1440,phone_1080x1920}.mp4   the one-prompt site
//   footage/stage-5c/home_scroll_{desktop_2560x1440,phone_1080x1920}.mp4   Home as approved at 5c
//
// Desktop copies are 1600x900: each pane of the window is at most about 1250 px
// wide on a 2560 screen. Phone copies are 540x960: a pane on a phone is about
// 175 px wide at device scale 3. Both keep 60 fps, so the scroll stays smooth.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "capture", "package.json"));
const ffmpeg = require("ffmpeg-static");
const OUT = path.join(ROOT, "src", "assets", "captures");
mkdirSync(OUT, { recursive: true });

const SOURCES = [
  { name: "before-scroll-desktop", src: "footage/stage-2/before_scroll_desktop_2560x1440.mp4", size: "1600:900", crf: 27 },
  { name: "before-scroll-phone", src: "footage/stage-2/before_scroll_phone_1080x1920.mp4", size: "540:960", crf: 27 },
  { name: "home-scroll-desktop", src: "footage/stage-5c/home_scroll_desktop_2560x1440.mp4", size: "1600:900", crf: 27 },
  { name: "home-scroll-phone", src: "footage/stage-5c/home_scroll_phone_1080x1920.mp4", size: "540:960", crf: 27 },
];

const run = (args) => {
  const r = spawnSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${args.join(" ")}`);
};
const kb = (f) => `${Math.round(statSync(f).size / 1024)} KB`;

for (const s of SOURCES) {
  const src = path.join(ROOT, s.src);
  if (!existsSync(src)) throw new Error(`Missing ${s.src}: run the capture script first.`);
  const mp4 = path.join(OUT, `${s.name}.mp4`);
  const poster = path.join(OUT, `${s.name}.webp`);
  run(["-i", src, "-vf", `scale=${s.size}:flags=lanczos`, "-an",
    "-c:v", "libx264", "-preset", "slower", "-crf", String(s.crf), "-pix_fmt", "yuv420p",
    "-profile:v", "high", "-g", "60", "-movflags", "+faststart", mp4]);
  const webm = path.join(OUT, `${s.name}.webm`);
  run(["-i", src, "-vf", `scale=${s.size}:flags=lanczos`, "-an",
    "-c:v", "libvpx-vp9", "-crf", "36", "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "2",
    "-g", "60", "-pix_fmt", "yuv420p", webm]);
  // The poster is the frame the clip opens on, so nothing jumps when it starts playing.
  run(["-i", src, "-frames:v", "1", "-vf", `scale=${s.size}:flags=lanczos`, "-c:v", "libwebp", "-quality", "82", poster]);
  console.log(`${s.name}: ${kb(webm)} webm, ${kb(mp4)} mp4, ${kb(poster)} poster`);
}
