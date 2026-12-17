// Stage 5 live checks (SPEC.md, stage 5 "Done when"), against the deployed site:
//   - kestrel-labs.co.uk serves the built site: each page byte for byte as in dist/
//     (run npm run build at the deployed commit first), apart from the Web
//     Analytics snippet Cloudflare adds to pages for browsers;
//   - before.kestrel-labs.co.uk serves before/index.html byte for byte;
//   - www and http:// redirect to https://kestrel-labs.co.uk in one hop;
//   - loading each page in a browser fires the Web Analytics request, and not on
//     the "before" site, with no console errors.
// Exits non-zero on any failure.
//
//   npm run check:live
//   node scripts/check-live.mjs --origin https://kestrel-labs.co.uk

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import { ROOT, DIST, builtPages } from "../tests/pages.mjs";

const args = process.argv.slice(2);
const at = args.indexOf("--origin");
const ORIGIN = at >= 0 ? args[at + 1] : "https://kestrel-labs.co.uk";
const host = new URL(ORIGIN).host;
const BEFORE = `https://before.${host}/`;
const sha = (b) => createHash("sha256").update(b).digest("hex");

const rows = [];
const record = (what, pass, detail) => rows.push({ what, result: pass ? "PASS" : "FAIL", detail });

// 1. Addresses, as a plain client (no browser, so no analytics snippet).
for (const pagePath of builtPages()) {
  const res = await fetch(new URL(pagePath, ORIGIN), { redirect: "manual" });
  const body = Buffer.from(await res.arrayBuffer());
  const local = await readFile(path.join(DIST, pagePath, "index.html"));
  const same = sha(body) === sha(local);
  record(`${ORIGIN}${pagePath}`, res.status === 200 && same, `${res.status}, ${body.length} bytes, ${same ? "same as dist/" : "DIFFERENT from dist/"}`);
}
{
  const res = await fetch(BEFORE, { redirect: "manual" });
  const body = Buffer.from(await res.arrayBuffer());
  const local = await readFile(path.join(ROOT, "before", "index.html"));
  const same = sha(body) === sha(local);
  record(BEFORE, res.status === 200 && same, `${res.status}, ${body.length} bytes, SHA-256 ${sha(body).slice(0, 12)}…, ${same ? "same as before/index.html" : "DIFFERENT from before/index.html"}`);
}
for (const [from, to] of [
  [`https://www.${host}/`, `${ORIGIN}/`],
  [`https://www.${host}/projects/?from=check`, `${ORIGIN}/projects/?from=check`],
  [`http://www.${host}/about/`, `${ORIGIN}/about/`],
  [`http://${host}/`, `${ORIGIN}/`],
  [`http://before.${host}/`, BEFORE],
]) {
  const res = await fetch(from, { redirect: "manual" });
  const location = res.headers.get("location");
  record(`${from}`, res.status === 301 && location === to, `${res.status} -> ${location}`);
}

// 2. Web Analytics in a real browser.
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const url of [...builtPages().map((p) => new URL(p, ORIGIN).href), BEFORE]) {
  const isBefore = url === BEFORE;
  const page = await browser.newPage();
  const beacon = [];
  const errors = [];
  page.on("response", (r) => { if (/cloudflareinsights\.com|\/cdn-cgi\/rum/.test(r.url())) beacon.push(`${r.request().method()} ${r.url().replace(/\?.*/, "")} ${r.status()}`); });
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(4000);
  // Judged while the page is still open, so a report sent only on leaving would not count.
  const rum = beacon.some((b) => b.includes("/cdn-cgi/rum") && /\s2\d\d$/.test(b));
  await page.close();
  const pass = (isBefore ? beacon.length === 0 : rum) && errors.length === 0;
  record(`analytics ${url}`, pass, `${isBefore ? "expect none" : "expect a 2xx /cdn-cgi/rum report"}: ${beacon.join("; ") || "no analytics requests"}${errors.length ? `; console errors: ${errors.join(" | ")}` : ""}`);
}
await browser.close();

console.table(rows);
const failed = rows.filter((r) => r.result === "FAIL").length;
console.log(failed ? `check:live: ${failed} FAILED` : "check:live: PASS");
process.exit(failed ? 1 : 0);
