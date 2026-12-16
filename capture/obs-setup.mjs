// Applies the Kestrel Labs recording settings to OBS Studio (profile and scene
// collection "Untitled"). OBS must be closed: it overwrites its files on exit.
//
// Usage (from capture/):
//   node obs-setup.mjs [--mic-gain-db 0] [--noise-suppression off|rnnoise]
//
// Every run backs up the files it changes to *.kl-backup-<timestamp> first.
// The reasons behind each setting are in notes/build-log.md, stage 1.

import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from "node:fs";
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// OBS_BASIC_DIR lets a dry run point at a copy of OBS's "basic" folder.
const DRY_RUN = Boolean(process.env.OBS_BASIC_DIR);
const OBS_DIR = process.env.OBS_BASIC_DIR ?? path.join(process.env.APPDATA, "obs-studio", "basic");
const PROFILE_DIR = path.join(OBS_DIR, "profiles", "Untitled");
const PROFILE_INI = path.join(PROFILE_DIR, "basic.ini");
const RECORD_ENCODER = path.join(PROFILE_DIR, "recordEncoder.json");
const SCENES_JSON = path.join(OBS_DIR, "scenes", "Untitled.json");
const RECORD_DIR = path.join(REPO_ROOT, "footage", "obs-inbox");

const MIC_DEVICE = "{0.0.1.00000000}.{c7799d99-b029-42eb-a2a8-9c9b4acacd32}"; // Mic In (Elgato Wave:XLR)
const WIDTH = 2560;
const HEIGHT = 1440;

// ---------- options ----------
const opts = { micGainDb: 0, noiseSuppression: "off" };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--mic-gain-db") opts.micGainDb = Number(argv[++i]);
  else if (argv[i] === "--noise-suppression") opts.noiseSuppression = argv[++i];
  else { console.error(`Unknown option ${argv[i]}`); process.exit(1); }
}
if (!Number.isFinite(opts.micGainDb) || Math.abs(opts.micGainDb) > 30) { console.error("--mic-gain-db must be between -30 and 30"); process.exit(1); }
if (!["off", "rnnoise"].includes(opts.noiseSuppression)) { console.error("--noise-suppression must be off or rnnoise"); process.exit(1); }

// ---------- safety ----------
const running = execSync('tasklist /FI "IMAGENAME eq obs64.exe" /NH').toString();
if (!DRY_RUN && running.toLowerCase().includes("obs64.exe")) {
  console.error("OBS is running. Close it first, then run this again.");
  process.exit(1);
}
for (const f of [PROFILE_INI, SCENES_JSON]) if (!existsSync(f)) { console.error(`Missing ${f}`); process.exit(1); }

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
for (const f of [PROFILE_INI, SCENES_JSON, RECORD_ENCODER]) {
  if (existsSync(f)) copyFileSync(f, `${f}.kl-backup-${stamp}`);
}
mkdirSync(RECORD_DIR, { recursive: true });

// ---------- profile (basic.ini) ----------
function readIni(file) {
  const text = readFileSync(file, "utf8").replace(/^﻿/, "");
  const sections = new Map();
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const sec = line.match(/^\[(.+)\]$/);
    if (sec) { current = sec[1]; if (!sections.has(current)) sections.set(current, new Map()); continue; }
    const eq = line.indexOf("=");
    if (current && eq > 0) sections.get(current).set(line.slice(0, eq), line.slice(eq + 1));
  }
  return sections;
}
function writeIni(file, sections) {
  const out = [];
  for (const [name, entries] of sections) {
    out.push(`[${name}]`);
    for (const [k, v] of entries) out.push(`${k}=${v}`);
    out.push("");
  }
  writeFileSync(file, "﻿" + out.join("\r\n"), "utf8");
}
function set(sections, section, values) {
  if (!sections.has(section)) sections.set(section, new Map());
  for (const [k, v] of Object.entries(values)) sections.get(section).set(k, String(v));
}

const ini = readIni(PROFILE_INI);
const iniPath = RECORD_DIR.replaceAll("\\", "\\\\");
set(ini, "Output", { Mode: "Advanced", FilenameFormatting: "%CCYY-%MM-%DD %hh-%mm-%ss" });
set(ini, "AdvOut", {
  RecType: "Standard",
  RecFilePath: iniPath,
  RecFormat2: "hybrid_mp4",
  RecEncoder: "obs_nvenc_h264_tex",
  RecUseRescale: "false",
  RecTracks: 15, // tracks 1 to 4
  RecAudioEncoder: "ffmpeg_aac",
  Track1Bitrate: 320, Track2Bitrate: 320, Track3Bitrate: 320, Track4Bitrate: 320,
  RecSplitFile: "false",
});
set(ini, "SimpleOutput", { FilePath: iniPath });
set(ini, "Video", {
  BaseCX: WIDTH, BaseCY: HEIGHT, OutputCX: WIDTH, OutputCY: HEIGHT,
  FPSType: 0, FPSCommon: 60, ScaleType: "lanczos",
  ColorFormat: "NV12", ColorSpace: "709", ColorRange: "Partial",
});
set(ini, "Audio", { SampleRate: 48000, ChannelSetup: "Stereo" });
set(ini, "Hotkeys", {
  "OBSBasic.StartRecording": JSON.stringify({ bindings: [{ control: true, shift: true, key: "OBS_KEY_F9" }] }),
  "OBSBasic.StopRecording": JSON.stringify({ bindings: [{ control: true, shift: true, key: "OBS_KEY_F10" }] }),
});
writeIni(PROFILE_INI, ini);

writeFileSync(RECORD_ENCODER, JSON.stringify({
  rate_control: "CQP",
  cqp: 16,
  preset2: "p7",
  tune: "hq",
  multipass: "fullres",
  profile: "high",
  keyint_sec: 1,
  bf: 2,
  lookahead: false,
  adaptive_quantization: true,
  gpu: 0,
}, null, 4));

// ---------- scene collection (Untitled.json) ----------
const scenes = JSON.parse(readFileSync(SCENES_JSON, "utf8").replace(/^﻿/, ""));

function source(id, name, settings, extra = {}) {
  return {
    name, uuid: randomUUID(), id, versioned_id: id, settings,
    mixers: 0, sync: 0, flags: 0, volume: 1.0, balance: 0.5, enabled: true, muted: false,
    "push-to-mute": false, "push-to-mute-delay": 0, "push-to-talk": false, "push-to-talk-delay": 0,
    hotkeys: {}, deinterlace_mode: 0, deinterlace_field_order: 0,
    monitoring_type: 0, monitoring_enabled: false, private_settings: {}, ...extra,
  };
}

const TRACK = { 1: 1, 2: 2, 3: 4, 4: 8 };
const FORCE_MONO = 2;

// Tracks: 1 full mix (mic + desktop), 2 mic only, 3 desktop only, 4 mic raw.
// Mic: processed, on track 1 and track 2.
const micFilters = [];
if (opts.noiseSuppression === "rnnoise") micFilters.push(source("noise_suppress_filter_v2", "Noise suppression", { method: "rnnoise" }));
if (opts.micGainDb !== 0) micFilters.push(source("gain_filter", "Gain", { db: opts.micGainDb }));
// Downward expander: turns breaths between words down without touching speech.
// Tuned on the stage 1 test clip: breaths at -45 to -60 dB drop 10 to 23 dB,
// speech (about -21 dB) and word endings are unchanged.
micFilters.push(source("expander_filter", "Breath expander", {
  presets: "expander", ratio: 4.0, threshold: -38.0, attack_time: 5, release_time: 120,
  output_gain: 0.0, detector: "RMS", knee_width: 1.0, sidechain_source: "none",
}));
micFilters.push(source("compressor_filter", "Compressor", {
  ratio: 3.0, threshold: -20.0, attack_time: 6, release_time: 100, output_gain: 0.0, sidechain_source: "none",
}));
micFilters.push(source("limiter_filter", "Limiter", { threshold: -1.0, release_time: 60 }));

Object.assign(scenes.AuxAudioDevice1, {
  name: "Mic/Aux",
  settings: { device_id: MIC_DEVICE },
  mixers: TRACK[1] | TRACK[2],
  flags: FORCE_MONO,
  filters: micFilters,
});

// Raw mic backup: same mic, no filters, track 4 only. Lets the voice be
// reprocessed in the edit if the filters ever do harm.
scenes.AuxAudioDevice2 = {
  ...source("wasapi_input_capture", "Mic raw (backup)", { device_id: MIC_DEVICE }),
  ...(scenes.AuxAudioDevice2?.id === "wasapi_input_capture" ? { uuid: scenes.AuxAudioDevice2.uuid } : {}),
  mixers: TRACK[4],
  flags: FORCE_MONO,
};

// Desktop audio: tracks 1 and 3, so it never reaches the voice-only tracks.
scenes.DesktopAudioDevice1.mixers = TRACK[1] | TRACK[3];

// Window capture of the Claude desktop app.
const scene = scenes.sources.find((s) => s.id === "scene");
let win = scenes.sources.find((s) => s.id === "window_capture" && s.name === "Claude window");
if (!win) {
  win = source("window_capture", "Claude window", {});
  scenes.sources.push(win);
}
win.settings = {
  window: "Claude:Chrome_WidgetWin_1:Claude.exe",
  method: 2,      // Windows Graphics Capture: needed for Chromium-based apps
  priority: 2,    // match title, otherwise any window of the same program
  cursor: true,
  client_area: true,
  capture_audio: false,
};

scene.name = "Claude Code";
scene.settings.items = scene.settings.items.filter((it) => it.source_uuid !== win.uuid);
scene.settings.items.push({
  name: win.name, source_uuid: win.uuid, visible: true, locked: false,
  rot: 0.0, align: 5, bounds_type: 2, bounds_align: 0, bounds_crop: false,
  crop_left: 0, crop_top: 0, crop_right: 0, crop_bottom: 0,
  id: 1, group_item_backup: false,
  pos: { x: 0.0, y: 0.0 }, scale: { x: 1.0, y: 1.0 }, bounds: { x: WIDTH, y: HEIGHT },
  scale_filter: "disable", blend_method: "default", blend_type: "normal",
  show_transition: { duration: 0 }, hide_transition: { duration: 0 }, private_settings: {},
});
scene.settings.id_counter = Math.max(scene.settings.id_counter ?? 0, 1);
scenes.scene_order = [{ name: "Claude Code" }];
scenes.current_scene = "Claude Code";
scenes.current_program_scene = "Claude Code";
scenes.resolution = { x: WIDTH, y: HEIGHT };

writeFileSync(SCENES_JSON, JSON.stringify(scenes, null, 4), "utf8");

console.log("OBS settings applied.");
console.log(`  Recording: ${WIDTH}x${HEIGHT} at 60 fps, NVENC H.264 CQP 16, hybrid MP4, to ${RECORD_DIR}`);
console.log("  Audio tracks: 1 mix, 2 mic, 3 desktop, 4 mic raw");
console.log(`  Mic chain: ${micFilters.map((f) => f.name).join(" > ")}`);
console.log("  Hotkeys: Ctrl+Shift+F9 start recording, Ctrl+Shift+F10 stop");
console.log(`  Backups: *.kl-backup-${stamp}`);
