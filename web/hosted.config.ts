import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke tests against an already running copy. No build, no global sign-in:
 *   BASE_URL=https://kudicubs.com npx playwright test -c hosted.config.ts
 * The emailed-code sign-in test only runs when MAILPIT_URL points at a test inbox (the live site sends real email).
 */
export default defineConfig({
  testDir: "./tests",
  testMatch: /hosted-smoke\.spec\.ts/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: 0,
  fullyParallel: false,
  workers: 1, // both sizes sign in as the same parent, and only the newest emailed code is valid
  reporter: [["list"]],
  use: { baseURL: process.env.BASE_URL ?? "https://kudicubs.com", trace: "retain-on-failure" },
  projects: [
    { name: "phone", use: { ...devices["iPhone 15"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
});
