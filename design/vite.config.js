// Vite builds the stage 3b rough version (proof/) the way Astro will build the
// real site in stage 4a: bundled, minified, Three.js in its own chunk. That makes
// the Lighthouse score from check 3 a fair forecast.
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: fileURLToPath(new URL("./proof", import.meta.url)),
  base: "./",
  build: { outDir: "dist", emptyOutDir: true, target: "es2022", assetsInlineLimit: 0, chunkSizeWarningLimit: 700 },
  worker: { format: "es" },
  server: { host: "127.0.0.1", port: 5181, strictPort: true },
  preview: { host: "127.0.0.1", port: 5182, strictPort: true },
});
