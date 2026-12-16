// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";

// https://astro.build/config
export default defineConfig({
  site: "https://kestrel-labs.co.uk",
  // React only for the React Bits effects, each hydrated when it scrolls into view.
  integrations: [react()],
  devToolbar: { enabled: false },
  vite: {
    // The 3D piece runs in a module worker (src/scripts/kestrel/kestrel-worker.js).
    worker: { format: "es" },
    build: { target: "es2022", assetsInlineLimit: 0, chunkSizeWarningLimit: 700 },
  },
});
