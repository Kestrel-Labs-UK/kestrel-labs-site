// Plain static file server for the design directions.
// Serves design/ as the site root, so each direction is at
//   http://localhost:5180/directions/<name>/
// and the libraries load from /node_modules/ through each page's import map.
// The stage 5b text treatments are at http://localhost:5180/treatments/; they
// read the real site's stylesheets from /site/styles/ (src/styles/, read-only),
// with each bare package @import pointed at design/node_modules/.
//
//   node serve.mjs [port]

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SITE_STYLES = path.join(ROOT, "..", "src", "styles");
const PORT = Number(process.argv[2] ?? 5180);
const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif",
  ".woff2": "font/woff2", ".woff": "font/woff", ".mp4": "video/mp4",
};

createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (urlPath.startsWith("/site/styles/")) {
      const css = path.join(SITE_STYLES, urlPath.slice("/site/styles/".length));
      if (!css.startsWith(SITE_STYLES) || path.extname(css) !== ".css") return res.writeHead(403).end();
      const text = (await readFile(css, "utf8")).replace(/@import "(?![./])([^"]+)"/g, '@import "/node_modules/$1"');
      return res.writeHead(200, { "content-type": MIME[".css"], "cache-control": "no-cache" }).end(text);
    }
    let file = path.join(ROOT, urlPath);
    if (!file.startsWith(ROOT)) return res.writeHead(403).end();
    if ((await stat(file)).isDirectory()) {
      if (!urlPath.endsWith("/")) return res.writeHead(301, { location: urlPath + "/" }).end();
      file = path.join(file, "index.html");
    }
    const body = await readFile(file);
    res.writeHead(200, { "content-type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream", "cache-control": "no-cache" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Design directions at http://localhost:${PORT}/directions/, text treatments at http://localhost:${PORT}/treatments/`));
