import {
  addCount,
  engagementSlug,
  getCount,
  sendContact,
} from "@/lib/client/engagement-api";
import { afterEach, describe, expect, it, vi } from "vitest";

const API = "https://api.example.dev";

function respond(status: number, body: unknown) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("engagementSlug", () => {
  it.each([
    ["/posts/a/", "/posts/a"],
    ["/posts/a", "/posts/a"],
    ["/", "/"],
  ])("maps %s to %s", (pathname, slug) => {
    expect(engagementSlug(pathname)).toBe(slug);
  });
});

describe("counters", () => {
  it("reads a count and encodes the slug", async () => {
    const fetchSpy = respond(200, { views: 12 });
    await expect(getCount(API, "views", "/posts/한글")).resolves.toBe(12);
    expect(fetchSpy.mock.calls[0][0]).toBe(
      `${API}/api/views?slug=${encodeURIComponent("/posts/한글")}`,
    );
  });

  it("posts an increment without credentials", async () => {
    const fetchSpy = respond(200, { likes: 3 });
    await expect(addCount(API, "likes", "/posts/a")).resolves.toBe(3);
    expect(fetchSpy.mock.calls[0][1]).toMatchObject({
      method: "POST",
      credentials: "omit",
    });
  });

  it.each([
    ["an error status", () => respond(503, { error: "unavailable" })],
    ["a malformed body", () => respond(200, { views: "12" })],
    [
      "a network failure",
      () => vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("down")),
    ],
  ])("returns null on %s", async (_label, setup) => {
    setup();
    await expect(getCount(API, "views", "/posts/a")).resolves.toBeNull();
  });
});

describe("sendContact", () => {
  const payload = { message: "hello there", token: "t" };

  it.each([
    [201, "sent"],
    [400, "rejected"],
    [403, "rejected"],
    [429, "unavailable"],
    [503, "unavailable"],
  ] as const)("maps status %i to %s", async (status, result) => {
    respond(status, {});
    await expect(sendContact(API, payload)).resolves.toBe(result);
  });

  it("waits for a slow answer that a counter would give up on", async () => {
    vi.useFakeTimers();
    try {
      vi.spyOn(globalThis, "fetch").mockImplementation(
        (_url, init) =>
          new Promise((resolve, reject) => {
            init?.signal?.addEventListener("abort", () =>
              reject(new DOMException("aborted", "AbortError")),
            );
            setTimeout(
              () => resolve(new Response("{}", { status: 201 })),
              11_000,
            );
          }),
      );
      const sent = sendContact(API, payload);
      const count = getCount(API, "views", "/posts/a");
      await vi.advanceTimersByTimeAsync(2_500);
      await expect(count).resolves.toBeNull();
      await vi.advanceTimersByTimeAsync(8_500);
      await expect(sent).resolves.toBe("sent");
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports unavailable when the request fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("down"));
    await expect(sendContact(API, payload)).resolves.toBe("unavailable");
  });
});
