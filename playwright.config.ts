import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Use the preinstalled Chromium when present (cloud sandbox); otherwise Playwright's own browser.
const localChromium = "/opt/pw-browsers/chromium";

export default defineConfig({
  testDir: "tests/e2e",
  use: {
    baseURL: "http://localhost:3100",
    ...devices["Desktop Chrome"],
    ...(existsSync(localChromium) ? { launchOptions: { executablePath: localChromium } } : {}),
  },
  projects: [{ name: "chromium" }],
  webServer: {
    command: "npx serve out -l 3100",
    url: "http://localhost:3100",
    reuseExistingServer: !process.env.CI,
  },
});
