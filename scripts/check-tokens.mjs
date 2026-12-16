// Check 2 (SPEC.md): every colour and font on the site comes from the tokens.
// Scans the site's own source under src/ and fails on any colour or font-family
// value written outside src/styles/tokens.css. It does not scan before/,
// design/, node_modules/ or build output, because none of them are under src/.
//
// What counts as a hard-coded colour: a hex value (#abc, #aabbcc, #aabbccdd), a
// colour function (rgb, hsl, hwb, lab, lch, oklab, oklch, color()), a three.js
// number colour (0xaabbcc), or a CSS colour name (red, white, ...) used as the
// value of a colour property or SVG fill/stroke. color-mix() of tokens is allowed.
// What counts as a hard-coded font: a font-family (CSS, SVG or JS fontFamily) or
// font shorthand whose value is anything but var(--font-...) or inherit.
//
//   node scripts/check-tokens.mjs        exits 1 and lists every problem found

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const TOKENS = path.join(SRC, "styles", "tokens.css");
const EXT = new Set([".css", ".astro", ".js", ".jsx", ".mjs", ".ts", ".tsx", ".svg", ".html", ".md", ".mdx"]);

const NAMED = "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen".split(" ");
const NAMED_RE = new RegExp(`(?<![-\\w])(${NAMED.join("|")})(?![-\\w])`, "i");
const COLOUR_PROPS = "color|background|background-color|background-image|fill|stroke|border|border-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?|border(?:-\\w+)*-color|outline|outline-color|box-shadow|text-shadow|caret-color|accent-color|text-decoration|text-decoration-color|column-rule|column-rule-color|stop-color|flood-color|lighting-color|scrollbar-color";

const RULES = [
  { what: "hex colour", re: /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g },
  { what: "colour function", re: /(?<![-\w.])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi },
  { what: "three.js number colour", re: /\b0x[0-9a-fA-F]{6}\b/g },
  // A CSS declaration or JS style property for colour whose value names a colour.
  { what: "named colour", re: new RegExp(`(?<![-\\w])(?:${COLOUR_PROPS})\\s*:\\s*([^;{}\\n]+)`, "gi"), test: (m) => NAMED_RE.test(m[1].replace(/var\([^)]*\)/g, "")) },
  { what: "named colour", re: /(?<![-\w])(?:fill|stroke|stop-color|color)\s*=\s*["'{]([^"'}]+)["'}]/gi, test: (m) => NAMED_RE.test(m[1]) },
  { what: "named colour", re: /Color\(\s*["'`]([^"'`]+)["'`]/g, test: (m) => NAMED_RE.test(m[1]) },
  // Fonts: any family that is not a token.
  { what: "font-family", re: /(?<![-\w])font-family\s*[:=]\s*["']?([^;{}"'\n>]+)/gi, test: (m) => !allowedFont(m[1]) },
  { what: "font shorthand", re: /(?<![-\w])font\s*:\s*([^;{}\n]+)/gi, test: (m) => !/^\s*(inherit|initial|unset|var\(--font-[\w-]+\))\s*$/i.test(m[1]) && !/var\(--font-/.test(m[1]) },
  { what: "fontFamily", re: /\bfontFamily\s*[:=]\s*["'`]?([^,;}\n]+)/g, test: (m) => !allowedFont(m[1].replace(/["'`]/g, "")) },
];

function allowedFont(value) {
  return /^\s*(inherit|initial|unset|var\(--font-[\w-]+\))\s*(!important)?\s*$/i.test(value.trim());
}

// Comments are not the site's colours or fonts: blank them out, keeping line numbers.
function stripComments(text, ext) {
  const blank = (s) => s.replace(/[^\n]/g, " ");
  let out = text.replace(/\/\*[\s\S]*?\*\//g, blank);
  if (ext !== ".css") out = out.replace(/(^|[\s;{}(])\/\/[^\n]*/g, (m, lead) => lead + blank(m.slice(lead.length)));
  if ([".astro", ".html", ".svg", ".md", ".mdx"].includes(ext)) out = out.replace(/<!--[\s\S]*?-->/g, blank);
  return out;
}

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (EXT.has(path.extname(entry.name).toLowerCase())) yield full;
  }
}

export async function checkTokens() {
  const problems = [];
  let files = 0;
  for await (const file of walk(SRC)) {
    if (path.resolve(file) === TOKENS) continue;
    files++;
    const ext = path.extname(file).toLowerCase();
    const text = stripComments(await readFile(file, "utf8"), ext);
    const lineAt = (i) => text.slice(0, i).split("\n").length;
    for (const rule of RULES) {
      for (const m of text.matchAll(rule.re)) {
        if (rule.test && !rule.test(m)) continue;
        const line = lineAt(m.index);
        const source = text.split("\n")[line - 1].trim().slice(0, 110);
        problems.push({ file: path.relative(ROOT, file).split(path.sep).join("/"), line, what: rule.what, source });
      }
    }
  }
  return { files, problems };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { files, problems } = await checkTokens();
  console.log(`Scanned ${files} files under src/ (tokens.css excluded).`);
  for (const p of problems) console.log(`  ${p.file}:${p.line}  ${p.what}: ${p.source}`);
  console.log(problems.length ? `FAIL: ${problems.length} hard-coded colour or font value(s).` : "PASS: no colour or font written outside the tokens.");
  process.exit(problems.length ? 1 : 0);
}
