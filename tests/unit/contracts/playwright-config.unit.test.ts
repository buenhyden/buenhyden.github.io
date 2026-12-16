import { describe, expect, it } from "vitest";

import {
  resolveChromiumLaunchOptions,
  resolvePlaywrightGlobalSetup,
  resolvePlaywrightWebServer,
} from "../../../scripts/test/playwright-runtime";

describe("Playwright browser runtime selection", () => {
  it("warms only the selected fixture server and leaves production export setup unchanged", () => {
    expect(
      resolvePlaywrightGlobalSetup({
        CONTENT_DRAFT_FIXTURES: "1",
        TEST_EXPORT: "1",
      }),
    ).toBe("scripts/test/reader-fixture-warmup.ts");
    expect(resolvePlaywrightGlobalSetup({ TEST_EXPORT: "1" })).toBeUndefined();
    expect(resolvePlaywrightGlobalSetup({})).toBeUndefined();
  });
  it("uses the fixture dev server even when a parent process exports TEST_EXPORT", () => {
    expect(
      resolvePlaywrightWebServer({
        CONTENT_DRAFT_FIXTURES: "1",
        TEST_EXPORT: "1",
        BASE_URL: "http://127.0.0.1:4317",
      }).command,
    ).toBe("node scripts/test/serve-reader-fixtures.mjs --port 4317");
  });

  it("rejects external fixture origins before starting a source-aware server", () => {
    expect(() =>
      resolvePlaywrightWebServer({
        CONTENT_DRAFT_FIXTURES: "1",
        BASE_URL: "https://example.invalid:4317",
      }),
    ).toThrow("local HTTP URL");
  });

  it("uses the ordinary local port when the fixture URL is omitted", () => {
    expect(
      resolvePlaywrightWebServer({ CONTENT_DRAFT_FIXTURES: "1" }).command,
    ).toBe("node scripts/test/serve-reader-fixtures.mjs --port 3000");
  });

  it("gives the fixture dev server the development profile over a parent BLOG_ENV", () => {
    expect(
      resolvePlaywrightWebServer({
        CONTENT_DRAFT_FIXTURES: "1",
        BLOG_ENV: "production",
      }).env,
    ).toEqual({ BLOG_ENV: "development" });
  });

  it("waits long enough for a cold fixture dev start to regenerate its images", () => {
    expect(
      resolvePlaywrightWebServer({ CONTENT_DRAFT_FIXTURES: "1" }).timeout,
    ).toBe(600_000);
  });

  it("serves the static export by default and never builds or starts Next", () => {
    const server = resolvePlaywrightWebServer({ BLOG_ENV: "development" });
    expect(server).toEqual(resolvePlaywrightWebServer({ TEST_EXPORT: "1" }));
    expect(server.command).toBe("node scripts/test/serve-static-out.mjs");
    expect(server).not.toHaveProperty("env");
  });

  it("uses the static export server for release browser verification", () => {
    expect(
      resolvePlaywrightWebServer({
        TEST_EXPORT: "1",
      }).command,
    ).toBe("node scripts/test/serve-static-out.mjs");
  });
});

describe("Playwright Chromium binary selection", () => {
  it("keeps the bundled browser when no binary is named", () => {
    expect(resolveChromiumLaunchOptions({})).toEqual({});
    expect(
      resolveChromiumLaunchOptions({
        PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: " ",
      }),
    ).toEqual({});
  });

  it("launches the named binary when the host provides one", () => {
    expect(
      resolveChromiumLaunchOptions({
        PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: "/opt/pw-browsers/chromium",
      }),
    ).toEqual({ executablePath: "/opt/pw-browsers/chromium" });
  });
});
