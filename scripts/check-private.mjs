// Private-details guard (SPEC.md, stage 7). Fails if a file in git, or a new file
// git would add, contains a key or token, an email address, a phone number or a
// home path (Windows or Mac), or if a commit not yet on GitHub has a personal or
// made-up address on it. A short script rather than a tool: it needs nothing installed,
// and it runs as part of npm run check.
//
// Text files (UTF-8, or UTF-16 as Windows PowerShell writes it) are scanned for all
// four. Binary files (images, video, fonts) are scanned for home paths only, since
// other patterns turn up by chance in binary data. Matches are printed masked.
//
// Not caught: a bare token with no name beside it (a 40-character Cloudflare token
// looks like any hash), so keep secrets in ignored files such as .env and .dev.vars.
//
//   node scripts/check-private.mjs       exits 1 and lists every finding

import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Known and accepted: the one-prompt site (before/) invented a contact address for
// itself. It is not a real person's address, and before/ must stay byte for byte.
const ALLOWED = [{ file: "before/index.html", what: "email address", match: /^hello@kestrellabs\.dev$/ }];

const HOME_PATHS = [
  // A drive letter (or Git Bash's /c), then Users and a name, with either slash, escaped or not
  { what: "Windows home path", re: /(?:\b[A-Za-z]:|\/[A-Za-z])(?:\\\\?|\/)+Users(?:\\\\?|\/)+[^\\/\s"'`<>]+/gi },
  // A Mac: /Users, then a name
  { what: "Mac home path", re: /(?<![A-Za-z0-9:_.-])\/Users\/(?!Shared\b)[^\/\s"'`<>()|\\\[\]]+/g },
  // Users and a name between backslashes, with no drive, as in a relative path
  { what: "Windows home path", re: /\\{1,2}Users\\{1,2}[^\\/\s"'`<>]+/gi },
];
// A name that says secret, then a value that looks like one: 16+ characters with
// both letters and digits, not a reference to the environment.
const SECRET_NAME = /[A-Za-z0-9_.-]*(?:api[_-]?key|token|secret|access[_-]?key|password|passwd|pwd)[A-Za-z0-9_.-]*/.source;
const SECRET_VALUE = (v) => /[A-Za-z]/.test(v) && /\d/.test(v) && !/^(?:process\.env|import\.meta|env\.)/.test(v);
const RULES = [
  ...HOME_PATHS,
  { what: "key or token", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { what: "key or token", re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{22,}/g },
  { what: "key or token", re: /\bxox[abposr]-[A-Za-z0-9-]{10,}/g },
  { what: "key or token", re: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}/g },
  { what: "key or token", re: /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}/g },
  { what: "key or token", re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { what: "key or token", re: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/g },
  { what: "key or token", re: new RegExp(`${SECRET_NAME}["']?\\s*[:=]\\s*["']?([A-Za-z0-9_\\-./+=~]{16,})`, "gi"), test: (m) => SECRET_VALUE(m[1]) },
  { what: "email address", re: /[A-Za-z0-9._%+-]+(?:@|%40)[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g },
  // UK: 07xxx xxx xxx, 01xxx / 01xx numbers, 02x xxxx xxxx, with +44 or 0044 in front or not
  { what: "phone number", re: /(?<![\w.#+-])(?:(?:\+44|0044)\s?\(?0?\)?\s?|\(?0)(?:7\d{3}|[1-3]\d{2,3})\)?[\s-]?\d{3}[\s-]?\d{3,4}(?![\w.-])/g },
  { what: "phone number", re: /(?<![\w.#+-])(?:(?:\+44|0044)\s?\(?0?\)?\s?|\(?0)[1-3]\d\)?[\s-]?\d{4}[\s-]?\d{4}(?![\w.-])/g },
  // International written as +<digits>, and US style, (NNN) NNN-NNNN or NNN-NNN-NNNN
  { what: "phone number", re: /(?<![\w.#-])\+[1-9]\d{8,14}(?![\w.-])/g },
  { what: "phone number", re: /(?<![\w.-])(?:\(\d{3}\)\s?|\d{3}-)\d{3}-\d{4}(?![\w.-])/g },
];

// UTF-16 (a byte-order mark, or a null in every other byte) is text, not binary.
function decode(bytes) {
  const head = bytes.subarray(0, 8000);
  if (head[0] === 0xff && head[1] === 0xfe) return { text: new TextDecoder("utf-16le").decode(bytes), binary: false };
  if (head[0] === 0xfe && head[1] === 0xff) return { text: new TextDecoder("utf-16be").decode(bytes), binary: false };
  if (!head.includes(0)) return { text: bytes.toString("utf8"), binary: false };
  let odd = 0, even = 0;
  for (let i = 0; i < head.length; i++) if (head[i] === 0) (i % 2 ? odd++ : even++);
  if (head.length >= 4 && odd >= head.length / 2 * 0.9) return { text: new TextDecoder("utf-16le").decode(bytes), binary: false };
  if (head.length >= 4 && even >= head.length / 2 * 0.9) return { text: new TextDecoder("utf-16be").decode(bytes), binary: false };
  return { text: bytes.toString("latin1"), binary: true };
}

const mask = (s) => (s.length <= 8 ? s[0] + "***" : s.slice(0, 4) + "***" + s.slice(-3));

export async function checkPrivate() {
  const list = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" });
  const files = [...new Set(list.split("\0").filter(Boolean))];
  const findings = [];
  let scanned = 0;
  for (const file of files) {
    let bytes;
    try { bytes = await readFile(path.join(ROOT, file)); } catch { continue; } // deleted but not yet committed
    scanned++;
    const { text, binary } = decode(bytes);
    const seen = []; // one finding per place, even when two rules match it
    for (const rule of binary ? HOME_PATHS : RULES) {
      for (const m of text.matchAll(rule.re)) {
        if (rule.test && !rule.test(m)) continue;
        if (ALLOWED.some((a) => a.file === file && a.what === rule.what && a.match.test(m[0]))) continue;
        const end = m.index + m[0].length;
        if (seen.some(([s, e]) => m.index < e && end > s)) continue;
        seen.push([m.index, end]);
        const line = binary ? "binary" : text.slice(0, m.index).split("\n").length;
        findings.push({ file, line, what: rule.what, match: mask(m[0]) });
      }
    }
  }
  // Commits that are not on GitHub yet: git can make up an address from the computer's
  // own name, and once pushed it is public. Only GitHub's no-reply addresses pass.
  let log = "";
  try { log = execFileSync("git", ["log", "--format=%h%x09%ae%x09%ce", "HEAD", "--not", "--remotes"], { cwd: ROOT, encoding: "utf8" }); } catch { /* no commits yet */ }
  for (const row of log.split("\n").filter(Boolean)) {
    const [hash, ...emails] = row.split("\t");
    for (const email of new Set(emails)) if (!/noreply(?:\.github)?\.com$|@noreply\.|noreply@/.test(email)) findings.push({ file: `commit ${hash}`, line: "author", what: "email address", match: mask(email) });
  }
  return { scanned, findings };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { scanned, findings } = await checkPrivate();
  for (const f of findings) console.log(`  ${f.file}:${f.line}  ${f.what}: ${f.match}`);
  console.log(findings.length ? `FAIL: ${findings.length} private detail(s) in ${scanned} files.` : `PASS: no private details in ${scanned} files.`);
  process.exit(findings.length ? 1 : 0);
}
