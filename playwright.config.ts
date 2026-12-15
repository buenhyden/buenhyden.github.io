import { defineConfig, devices } from "@playwright/test";
import {
  resolveChromiumLaunchOptions,
  resolvePlaywrightGlobalSetup,
  resolvePlaywrightWebServer,
} from "./scripts/test/playwright-runtime";

process.env.PLAYWRIGHT_TEST = "1";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: ["**/*.spec.ts"],
  fullyParallel: !process.env.TEST_EXPORT,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI || process.env.TEST_EXPORT ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: process.env.BASE_URL || "http://127.0.0.1:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    launchOptions: resolveChromiumLaunchOptions(),
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 7"] },
    },
  ],

  globalSetup: resolvePlaywrightGlobalSetup(),
  webServer: resolvePlaywrightWebServer(),
});
