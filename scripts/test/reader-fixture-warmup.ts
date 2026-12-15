import type { FullConfig } from "@playwright/test";
import { READER_ROUTES } from "../../tests/fixtures/reader-corpus.mjs";

const WARMUP_LIMIT_MS = 300_000;
const routes = [
  ...[
    "/",
    "/en/",
    "/posts/",
    "/blog/",
    "/en/blog/",
    "/til/",
    "/categories/",
    "/tags/",
    "/series/",
    "/search/",
    "/about/",
    "/about/projects/",
    READER_ROUTES.technical,
    READER_ROUTES.essay,
    READER_ROUTES.essayEn,
    READER_ROUTES.til,
    READER_ROUTES.travel,
    READER_ROUTES.travelEn,
  ].map((route) => ({ route, status: 200 })),
  ...[
    READER_ROUTES.formerTechnical,
    "/series/greedy-algorithms-heuristics/",
    "/404.html",
  ].map((route) => ({ route, status: 404 })),
];

// Cold Next compilation belongs to setup. Keep all per-test deadlines unchanged.
// This bounded warm phase follows the separate 600-second server startup phase.
export async function warmReaderRoutes(baseURL: string) {
  const origin = new URL(baseURL);
  if (
    origin.protocol !== "http:" ||
    !["localhost", "127.0.0.1"].includes(origin.hostname) ||
    origin.username ||
    origin.password
  ) {
    throw new Error(
      "Reader warmup requires a local HTTP origin without credentials",
    );
  }
  const started = Date.now();
  const deadline = started + WARMUP_LIMIT_MS;
  const assets = new Set<string>();
  const get = async (url: URL, status: number) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0)
      throw new Error("Reader warmup exceeded its 300-second setup limit");
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(remaining),
    });
    if (response.status !== status)
      throw new Error(
        `Reader warmup ${url.pathname}: expected ${status}, received ${response.status}`,
      );
    return response.text();
  };
  for (const { route, status } of routes) {
    const html = await get(new URL(route, origin), status);
    if (!/<main\b/i.test(html))
      throw new Error(`Reader warmup ${route}: missing main surface`);
    // Request client bundles too, so the first test does not trigger their
    // compilation after DOMContentLoaded while waiting for a client effect.
    for (const match of html.matchAll(
      /<script\b[^>]*\bsrc=["']([^"']+)["']/gi,
    )) {
      const url = new URL(match[1].replaceAll("&amp;", "&"), origin);
      if (url.origin !== origin.origin || !url.pathname.startsWith("/_next/"))
        continue;
      if (assets.has(url.href)) continue;
      await get(url, 200);
      assets.add(url.href);
    }
  }
  const result = {
    routes: routes.length,
    clientAssets: assets.size,
    elapsedMs: Date.now() - started,
    limitMs: WARMUP_LIMIT_MS,
  };
  console.log("[reader-fixture-warmup]", JSON.stringify(result));
  return result;
}

export default async function readerFixtureWarmup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL;
  if (!baseURL)
    throw new Error("Reader warmup requires the configured local baseURL");
  await warmReaderRoutes(baseURL);
}
