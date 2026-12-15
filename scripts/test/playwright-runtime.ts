type PlaywrightEnvironment = Record<string, string | undefined>;

export function resolvePlaywrightGlobalSetup(
  environment: PlaywrightEnvironment = process.env,
) {
  return environment.CONTENT_DRAFT_FIXTURES === "1"
    ? "scripts/test/reader-fixture-warmup.ts"
    : undefined;
}

export function resolvePlaywrightWebServer(
  environment: PlaywrightEnvironment = process.env,
) {
  const url = environment.BASE_URL || "http://127.0.0.1:3000";
  if (environment.CONTENT_DRAFT_FIXTURES === "1") {
    const target = new URL(url);
    if (
      target.protocol !== "http:" ||
      !["localhost", "127.0.0.1"].includes(target.hostname)
    ) {
      throw new Error("Reader fixtures require a local HTTP URL");
    }
    return {
      command: `node scripts/test/serve-reader-fixtures.mjs --port ${target.port || "3000"}`,
      // Fixtures need drafts; a parent profile (CI exports production) would
      // otherwise conflict with the wrapper's --profile development.
      env: { BLOG_ENV: "development" },
      url,
      reuseExistingServer: false,
      // A cold dev start regenerates every Open Graph image first; in CI it has
      // taken more than 300 s, so the limit leaves room for that.
      timeout: 600 * 1000,
    };
  }
  // Everything else, with or without TEST_EXPORT, reads the static export in
  // out/; Playwright never builds or starts Next itself.
  return {
    command: "node scripts/test/serve-static-out.mjs",
    url,
    reuseExistingServer: !environment.CI,
    timeout: 120 * 1000,
  };
}

/**
 * A host whose preinstalled Chromium build differs from the one this
 * Playwright release expects can name its own binary. Unset, Playwright keeps
 * resolving its bundled browser, so CI and ordinary checkouts are unchanged.
 */
export function resolveChromiumLaunchOptions(
  environment: PlaywrightEnvironment = process.env,
): { executablePath?: string } {
  const executablePath =
    environment.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?.trim();
  return executablePath ? { executablePath } : {};
}
