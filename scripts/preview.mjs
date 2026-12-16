// Serves the built site (dist/) for the Playwright checks when they run on their
// own. Uses Astro's programmatic preview, which, unlike `astro preview`, can run
// alongside another preview server.   node scripts/preview.mjs [port]
import { preview } from "astro";
import { ROOT } from "../tests/pages.mjs";

const port = Number(process.argv[2] ?? 4329);
await preview({ root: ROOT, logLevel: "warn", server: { port, host: "127.0.0.1" } });
console.log(`Serving dist/ at http://127.0.0.1:${port}/`);
