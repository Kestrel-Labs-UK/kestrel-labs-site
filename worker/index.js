// The Cloudflare Worker in front of the site (wrangler.jsonc). It runs before
// the assets (run_worker_first) because the static files alone cannot tell
// hosts apart. Astro's hashed files under /_astro/ and the favicon skip it (see
// wrangler.jsonc); their long cache header is set in public/_headers.
//
//   kestrel-labs.co.uk          the built site (dist/)
//   www.kestrel-labs.co.uk      301 to the same path on kestrel-labs.co.uk
//   before.kestrel-labs.co.uk   the stage 2 site, before/index.html byte for byte,
//                               copied to dist/_before/ by scripts/add-before.mjs
//
// http:// on any of these goes to https:// (www straight to the main address).
// Any other host (wrangler dev on localhost) is served as the main site.
//
// Only the default export: workerd treats every named export as an entry point.

const APEX = "kestrel-labs.co.uk";
const WWW = `www.${APEX}`;
const BEFORE = `before.${APEX}`;
const BEFORE_DIR = "/_before/";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ours = url.hostname === APEX || url.hostname.endsWith(`.${APEX}`);

    if (url.hostname === WWW || (ours && url.protocol === "http:")) {
      url.protocol = "https:";
      url.port = "";
      if (url.hostname === WWW) url.hostname = APEX;
      return Response.redirect(url.href, 301);
    }

    if (url.hostname === BEFORE) return before(request, url, env);

    // The stage 2 copy is only reachable on its own address.
    if (url.pathname === BEFORE_DIR.slice(0, -1) || url.pathname.startsWith(BEFORE_DIR)) return notFound();

    return env.ASSETS.fetch(request);
  },
};

/** The one-page "before" site. Anything but its one page is a 404, as it was in stage 2. */
async function before(request, url, env) {
  if (url.pathname !== "/" && url.pathname !== "/index.html") return notFound();
  const assetUrl = new URL(BEFORE_DIR, url);
  const response = await env.ASSETS.fetch(new Request(assetUrl, request));
  const out = new Response(response.body, response);
  // no-transform keeps Cloudflare from editing the page on its way out, such as
  // adding the Web Analytics snippet: the stage 2 site is served unchanged.
  const cache = out.headers.get("Cache-Control");
  out.headers.set("Cache-Control", cache ? `${cache}, no-transform` : "no-transform");
  return out;
}

function notFound() {
  return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
