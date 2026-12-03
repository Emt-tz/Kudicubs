import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke tests against an already running copy (for example the shared test server). No build, no global sign-in:
 *   BASE_URL=http://35.175.237.89 MAILPIT_URL=http://35.175.237.89:8025 npx playwright test -c hosted.config.ts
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
  use: { baseURL: process.env.BASE_URL ?? "http://35.175.237.89", trace: "retain-on-failure" },
  projects: [
    { name: "phone", use: { ...devices["iPhone 15"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
});
