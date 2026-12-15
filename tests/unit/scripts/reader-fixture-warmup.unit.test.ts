import { afterEach, describe, expect, it, vi } from "vitest";
import { warmReaderRoutes } from "../../../scripts/test/reader-fixture-warmup";
import { READER_ROUTES } from "../../fixtures/reader-corpus.mjs";

afterEach(() => vi.unstubAllGlobals());

describe("reader fixture cold-route setup", () => {
  it("checks every synthetic reader and warms each local client bundle once", async () => {
    const fetcher = vi.fn(async (url: URL, options: RequestInit) => {
      expect(url.origin).toBe("http://127.0.0.1:4318");
      expect(options.redirect).toBe("manual");
      expect(options.signal).toBeInstanceOf(AbortSignal);
      if (url.pathname.startsWith("/_next/"))
        return new Response("client bundle", { status: 200 });
      const missing = [
        READER_ROUTES.formerTechnical,
        "/series/greedy-algorithms-heuristics/",
        "/404.html",
      ].includes(url.pathname);
      return new Response(
        '<main>fixture</main><script src="/_next/shared.js"></script><script src="https://example.invalid/never.js"></script>',
        { status: missing ? 404 : 200 },
      );
    });
    vi.stubGlobal("fetch", fetcher);
    const result = await warmReaderRoutes("http://127.0.0.1:4318");
    expect(result.clientAssets).toBe(1);
    const paths = fetcher.mock.calls.map(([url]) => url.pathname);
    for (const route of [
      READER_ROUTES.technical,
      READER_ROUTES.essay,
      READER_ROUTES.essayEn,
      READER_ROUTES.til,
      READER_ROUTES.travel,
      READER_ROUTES.travelEn,
    ])
      expect(paths).toContain(route);
    expect(paths.filter((route) => route === "/_next/shared.js")).toHaveLength(
      1,
    );
  });

  it("fails setup on a bad HTTP response instead of starting assertions on an error page", async () => {
    const fetcher = vi.fn(async () => new Response("failure", { status: 500 }));
    vi.stubGlobal("fetch", fetcher);
    await expect(warmReaderRoutes("http://localhost:4318")).rejects.toThrow(
      "expected 200, received 500",
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("rejects unavailable client bundles and never follows redirects", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: URL) =>
        url.pathname.startsWith("/_next/")
          ? new Response(null, {
              status: 302,
              headers: { Location: "https://example.invalid/" },
            })
          : new Response(
              '<main>fixture</main><script src="/_next/client.js"></script>',
            ),
      ),
    );
    await expect(warmReaderRoutes("http://localhost:4318")).rejects.toThrow(
      "expected 200, received 302",
    );
  });

  it("rejects external or credentialled origins before any request", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    for (const url of [
      "https://example.invalid",
      "http://user:pass@localhost:4318",
    ])
      await expect(warmReaderRoutes(url)).rejects.toThrow(
        "local HTTP origin without credentials",
      );
    expect(fetcher).not.toHaveBeenCalled();
  });
});
