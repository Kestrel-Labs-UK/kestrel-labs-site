// Capture script for Kestrel Labs (see SPEC.md, "Capture").
//
// Usage:
//   node capture.mjs <url-or-folder> <stage> [--name label] [--path sub/page/] [--into sub] [--shots-only [--reduced]] [--speed 0.6] [--fps 60]
//
//   <url-or-folder>  A web address (https://..., http://localhost:4321) or a local
//                    folder, which is served by a plain static file server.
//   <stage>          1, 2, 3a, 3b, 4a, 4b, 5, 5b, 5c or 6. Files go to footage/stage-<stage>/.
//   --name           Label at the start of each file name. Default: the host name.
//   --path           With a folder: the page to capture inside it, e.g. directions/a/.
//                    (Leave off the leading "/": Git Bash on Windows rewrites
//                    arguments that start with "/" into Windows paths.)
//                    The whole folder is still served, so pages can load files from
//                    elsewhere in it. Default: the folder's own index.html.
//   --into           A subfolder of footage/stage-<stage>/ for the files, e.g. before.
//   --shots-only     Take the three screenshots and skip the recordings.
//   --reduced        With --shots-only: emulate reduced motion, so the screenshots
//                    show every text at rest instead of mid-animation.
//   --speed          Scroll speed in screen heights per second. Default 0.6.
//   --fps            Frame rate of the recordings. Default 60.
//
// Produces, for one page:
//   <name>_scroll_desktop_2560x1440.mp4   top-to-bottom scroll, 2560x1440 viewport
//   <name>_scroll_phone_1080x1920.mp4     top-to-bottom scroll, 360x640 at scale 3
//   <name>_screenshot_desktop_2560x1440.png   full page
//   <name>_screenshot_desktop_1920x1080.png   full page
//   <name>_screenshot_phone_390x844.png       full page
//
// How the recordings are made: the page's clock (timers, requestAnimationFrame,
// Date, performance.now) is paused, then for each frame the script scrolls a
// step, advances the clock by exactly one frame and takes a screenshot. Frames
// are encoded with ffmpeg. This gives smooth, sharp video at the exact output
// size, however slow the machine. Limit: CSS transitions and animations run on
// the browser's real clock, so they can look faster than in real use.

import { chromium } from "playwright";
import ffmpegPath from "ffmpeg-static";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdir, readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const STAGES = ["1", "2", "3a", "3b", "4a", "4b", "5", "5b", "5c", "6"];
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const RECORDINGS = [
  { label: "scroll_desktop_2560x1440", viewport: { width: 2560, height: 1440 }, scale: 1, mobile: false },
  { label: "scroll_phone_1080x1920", viewport: { width: 360, height: 640 }, scale: 3, mobile: true },
];
const SCREENSHOTS = [
  { label: "screenshot_desktop_2560x1440", viewport: { width: 2560, height: 1440 }, scale: 1, mobile: false },
  { label: "screenshot_desktop_1920x1080", viewport: { width: 1920, height: 1080 }, scale: 1, mobile: false },
  { label: "screenshot_phone_390x844", viewport: { width: 390, height: 844 }, scale: 3, mobile: true },
];

const HOLD_TOP_S = 1.0;
const HOLD_BOTTOM_S = 1.5;
const EASE_S = 0.8; // time spent speeding up at the start and slowing down at the end

function parseArgs(argv) {
  const positional = [];
  const opts = { speed: 0.6, fps: 60, name: null, path: null, into: null, shotsOnly: false, reduced: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--name") opts.name = argv[++i];
    else if (a === "--speed") opts.speed = Number(argv[++i]);
    else if (a === "--fps") opts.fps = Number(argv[++i]);
    else if (a === "--path") opts.path = argv[++i];
    else if (a === "--into") opts.into = argv[++i];
    else if (a === "--shots-only") opts.shotsOnly = true;
    else if (a === "--reduced") opts.reduced = true;
    else if (a.startsWith("--")) fail(`Unknown option ${a}`);
    else positional.push(a);
  }
  if (positional.length !== 2) fail("Give a URL or folder, then a stage number.");
  const [target, stage] = positional;
  if (!STAGES.includes(stage)) fail(`Stage must be one of ${STAGES.join(", ")}.`);
  if (!(opts.speed > 0)) fail("--speed must be a positive number.");
  if (!(opts.fps >= 1 && opts.fps <= 120)) fail("--fps must be between 1 and 120.");
  if (opts.name && !/^[\w.-]+$/.test(opts.name)) fail("--name may use letters, digits, '.', '-' and '_' only.");
  if (opts.path && !/^\/?[\w.-][\w./-]*$/.test(opts.path)) fail("--path is a page inside the folder, like directions/a/, using letters, digits, '.', '-', '_' and '/' only.");
  if (opts.reduced && !opts.shotsOnly) fail("--reduced only works with --shots-only: recordings show the motion.");
  if (opts.into && !/^[\w-]+$/.test(opts.into)) fail("--into is one folder name, using letters, digits, '-' and '_' only.");
  return { target, stage, ...opts };
}

function fail(msg) {
  console.error(`capture: ${msg}`);
  console.error("Usage: node capture.mjs <url-or-folder> <stage> [--name label] [--path sub/page/] [--into sub] [--shots-only [--reduced]] [--speed 0.6] [--fps 60]");
  process.exit(1);
}

// ---------- plain static file server, for local folders ----------

const MIME = {
  ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".gif": "image/gif", ".webp": "image/webp", ".avif": "image/avif", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf",
  ".mp4": "video/mp4", ".webm": "video/webm", ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml", ".wasm": "application/wasm", ".glb": "model/gltf-binary",
};

async function serveFolder(root) {
  const server = createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
      let file = path.join(root, urlPath);
      if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
      if (existsSync(file) && (await stat(file)).isDirectory()) file = path.join(file, "index.html");
      const body = await readFile(file);
      res.writeHead(200, { "content-type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream" });
      res.end(body);
    } catch {
      res.writeHead(404).end("Not found");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}

// ---------- page helpers ----------

async function newPage(browser, spec, { clock, reduced = false }) {
  const context = await browser.newContext({
    viewport: spec.viewport,
    deviceScaleFactor: spec.scale,
    isMobile: spec.mobile,
    hasTouch: spec.mobile,
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  if (clock) await page.clock.install();
  return { context, page };
}

async function load(page, url) {
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready);
}

// Scroll down in real time so lazy-loaded content appears, then return to the top.
async function preload(page) {
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const step = Math.round(window.innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await sleep(120);
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await sleep(400);
    window.scrollTo(0, 0);
    await sleep(400);
  });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
}

async function scrollRange(page) {
  return page.evaluate(() => ({
    max: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
    vh: window.innerHeight,
  }));
}

// Position (0..1) at time t for a move of length `total` seconds with eased ends.
function easedProgress(t, total) {
  const e = Math.min(EASE_S, total / 2);
  const cruise = total - 2 * e;
  const v = 1 / (cruise + e); // cruising speed, so the whole move covers 1
  if (t <= 0) return 0;
  if (t >= total) return 1;
  if (t < e) return (v * t * t) / (2 * e);
  if (t < e + cruise) return (v * e) / 2 + v * (t - e);
  const r = total - t;
  return 1 - (v * r * r) / (2 * e);
}

// ---------- recording ----------

function startEncoder(outFile, fps) {
  const ff = spawn(ffmpegPath, [
    "-y", "-loglevel", "error",
    "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "-",
    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
    "-movflags", "+faststart", outFile,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  let pipeError = null;
  ff.stdin.on("error", (err) => { pipeError = err; });
  const done = new Promise((resolve, reject) => {
    ff.on("error", reject);
    ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`))));
  });
  const write = async (buf) => {
    if (pipeError) throw pipeError;
    if (!ff.stdin.write(buf)) await new Promise((resolve) => ff.stdin.once("drain", resolve));
  };
  const end = () => { ff.stdin.end(); return done; };
  return { write, end };
}

async function record(browser, url, spec, opts, outFile) {
  const { context, page } = await newPage(browser, spec, { clock: true });
  try {
    await load(page, url);
    await preload(page);
    await page.waitForTimeout(1000); // let entrance animations play on the real clock
    const { max, vh } = await scrollRange(page);
    const scrollSeconds = max > 0 ? Math.max(2 * EASE_S, max / (vh * opts.speed)) : 0;
    const totalSeconds = HOLD_TOP_S + scrollSeconds + HOLD_BOTTOM_S;
    const frames = Math.round(totalSeconds * opts.fps);
    const frameMs = 1000 / opts.fps;

    // Pause a little ahead of the page's current time: the page clock keeps
    // running while this request travels, and pausing in the past is an error.
    const startMs = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(startMs + 500);

    const enc = startEncoder(outFile, opts.fps);
    let advancedMs = 0;
    for (let i = 0; i < frames; i++) {
      const t = i / opts.fps - HOLD_TOP_S;
      const y = Math.round(easedProgress(t, scrollSeconds) * max);
      await page.evaluate((y) => window.scrollTo(0, y), y);
      const targetMs = Math.round((i + 1) * frameMs);
      await page.clock.runFor(targetMs - advancedMs);
      advancedMs = targetMs;
      await enc.write(await page.screenshot({ type: "png", caret: "hide" }));
      if (i % opts.fps === 0) process.stdout.write(`\r  ${spec.label}: frame ${i + 1}/${frames}`);
    }
    await enc.end();
    process.stdout.write(`\r  ${spec.label}: ${frames} frames, ${totalSeconds.toFixed(1)} s          \n`);
  } finally {
    await context.close();
  }
}

async function screenshot(browser, url, spec, outFile, reduced) {
  const { context, page } = await newPage(browser, spec, { clock: false, reduced });
  try {
    await load(page, url);
    await preload(page);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: outFile, fullPage: true, type: "png", caret: "hide" });
    console.log(`  ${spec.label}: saved`);
  } finally {
    await context.close();
  }
}

// ---------- main ----------

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let url = args.target;
  let server = null;

  if (existsSync(args.target) && (await stat(args.target)).isDirectory()) {
    ({ server, url } = await serveFolder(path.resolve(args.target)));
    console.log(`Serving ${path.resolve(args.target)} at ${url}`);
    if (args.path) url = new URL(args.path.replace(/^\//, ""), url).href;
  } else {
    if (args.path) fail("--path only works with a folder.");
    try { new URL(url); } catch { fail(`"${args.target}" is not a URL or an existing folder.`); }
  }

  const name = args.name ?? (server ? path.basename(path.resolve(args.target)) : new URL(url).hostname.replace(/^www\./, ""));
  const outDir = path.join(REPO_ROOT, "footage", `stage-${args.stage}`, args.into ?? "");
  await mkdir(outDir, { recursive: true });

  console.log(`Capturing ${url} -> ${outDir}`);
  const browser = await chromium.launch();
  const written = [];
  try {
    for (const spec of SCREENSHOTS) {
      const out = path.join(outDir, `${name}_${spec.label}.png`);
      await screenshot(browser, url, spec, out, args.reduced);
      written.push(out);
    }
    for (const spec of args.shotsOnly ? [] : RECORDINGS) {
      const out = path.join(outDir, `${name}_${spec.label}.mp4`);
      await record(browser, url, spec, args, out);
      written.push(out);
    }
  } finally {
    await browser.close();
    server?.close();
  }
  console.log("Done. Files:");
  for (const f of written) console.log(`  ${f}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
