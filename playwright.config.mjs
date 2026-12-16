// Playwright runs checks 1, 4 and 5 (SPEC.md, Checks) against the built site.
// `npm run check` starts the server and passes BASE_URL; run on its own,
// Playwright starts `astro preview` itself (build first).
import { defineConfig } from "@playwright/test";

const external = process.env.BASE_URL;
const baseURL = external ?? "http://127.0.0.1:4329";

export default defineConfig({
  testDir: "tests",
  testMatch: /.*\.spec\.mjs/,
  outputDir: "check-results/playwright",
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 120_000,
  reporter: [["list"]],
  use: {
    baseURL,
    browserName: "chromium",
    // WebGL in headless Chromium, so the 3D piece really runs during the checks.
    launchOptions: { args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
  },
  webServer: external ? undefined : {
    command: "node scripts/preview.mjs 4329",
    url: baseURL,
    reuseExistingServer: true,
  },
});
