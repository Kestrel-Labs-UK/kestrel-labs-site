// Routing tests for the Worker (worker/index.js), run by `npm run test:worker`
// and as part of every deploy build. The assets binding is faked: it answers
// with the path it was asked for, as Cloudflare's asset server would look it up.

import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./index.js";

const env = {
  ASSETS: {
    async fetch(request) {
      const { pathname } = new URL(request.url);
      return new Response(`asset ${pathname}`, { headers: { "Cache-Control": "public, max-age=0, must-revalidate" } });
    },
  },
};
const get = (url) => worker.fetch(new Request(url), env);

test("main address serves the site", async () => {
  const res = await get("https://kestrel-labs.co.uk/about/");
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "asset /about/");
});

test("www redirects to the main address, keeping path and query", async () => {
  const res = await get("https://www.kestrel-labs.co.uk/projects/?a=1");
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("Location"), "https://kestrel-labs.co.uk/projects/?a=1");
});

test("http goes to https, www included, in one hop", async () => {
  for (const [from, to] of [
    ["http://kestrel-labs.co.uk/", "https://kestrel-labs.co.uk/"],
    ["http://www.kestrel-labs.co.uk/about/", "https://kestrel-labs.co.uk/about/"],
    ["http://before.kestrel-labs.co.uk/", "https://before.kestrel-labs.co.uk/"],
  ]) {
    const res = await get(from);
    assert.equal(res.status, 301, from);
    assert.equal(res.headers.get("Location"), to, from);
  }
});

test("before address serves the stage 2 copy, marked no-transform", async () => {
  for (const path of ["/", "/index.html"]) {
    const res = await get(`https://before.kestrel-labs.co.uk${path}`);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), "asset /_before/");
    assert.equal(res.headers.get("Cache-Control"), "public, max-age=0, must-revalidate, no-transform");
  }
});

test("before address has no other pages, and the main site's pages are not on it", async () => {
  for (const path of ["/about/", "/_astro/x.js", "/_before/"]) {
    assert.equal((await get(`https://before.kestrel-labs.co.uk${path}`)).status, 404, path);
  }
});

test("the stage 2 copy is not reachable on the main address", async () => {
  for (const path of ["/_before", "/_before/", "/_before/index.html"]) {
    assert.equal((await get(`https://kestrel-labs.co.uk${path}`)).status, 404, path);
  }
});

test("hashed build files are cached for a year, pages are not", async () => {
  const asset = await get("https://kestrel-labs.co.uk/_astro/index.abc123.js");
  assert.equal(asset.headers.get("Cache-Control"), "public, max-age=31536000, immutable");
  const page = await get("https://kestrel-labs.co.uk/");
  assert.equal(page.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
});

test("local hosts (wrangler dev) are served as the main site, not redirected", async () => {
  const res = await get("http://localhost:8787/");
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "asset /");
});
