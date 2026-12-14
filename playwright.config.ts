import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// The whole stack, as people use it: the website (next build + next start) in front of the
// API, which runs on a throwaway PostgreSQL seeded with the labelled demo world. Nothing
// touches the development database or ports: the API is on 4100 and the site on 3100.
// backend/scripts/e2e-stack.mjs starts and deletes the database and the API.
const WEB = "http://localhost:3100";
const API = "http://127.0.0.1:4100";

// Use the preinstalled Chromium when present (cloud sandbox); otherwise Playwright's own browser.
const localChromium = "/opt/pw-browsers/chromium";

export default defineConfig({
  testDir: "tests/e2e",
  globalTeardown: "./tests/e2e/teardown.ts",
  // One database for the run, so files run one at a time, in order.
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: WEB,
    ...devices["Desktop Chrome"],
    trace: "retain-on-failure",
    ...(existsSync(localChromium) ? { launchOptions: { executablePath: localChromium } } : {}),
  },
  projects: [
    // Signs each demo person in once and saves the session: the API allows 10 codes per address per 10 minutes.
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "chromium", dependencies: ["setup"] },
  ],
  webServer: [
    {
      command: "node scripts/e2e-stack.mjs",
      cwd: "backend",
      url: `${API}/api/health`,
      timeout: 300_000,
      reuseExistingServer: false,
      stdout: "pipe",
    },
    {
      // The /api rewrite is fixed when the site is built, so the build must know where the API is.
      command: "npx next build && npx next start -p 3100",
      url: WEB,
      timeout: 600_000,
      reuseExistingServer: false,
      env: { SHOHAYOK_API_ORIGIN: API, SHOHAYOK_DEMO: "true" },
    },
  ],
});
