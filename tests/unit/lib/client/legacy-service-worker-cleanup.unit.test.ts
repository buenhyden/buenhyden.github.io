import {
  cleanupLegacyBrowserState,
  type LegacyCleanupResult as CleanupResult,
} from "@/lib/client/legacy-service-worker-cleanup";
import { describe, expect, it, vi } from "vitest";

const emptyResult: CleanupResult = {
  registrationsFound: 0,
  registrationsUnregistered: 0,
  registrationFailures: 0,
  cachesFound: 0,
  cachesDeleted: 0,
  cacheFailures: 0,
};

describe("cleanupLegacyBrowserState", () => {
  it("resolves safely when browser cleanup APIs are unavailable", async () => {
    await expect(cleanupLegacyBrowserState({})).resolves.toEqual(emptyResult);
  });

  it("unregisters workers and deletes cache entries with deterministic counts", async () => {
    const unregisterFirst = vi.fn().mockResolvedValue(true);
    const unregisterSecond = vi.fn().mockResolvedValue(false);
    const deleteCache = vi.fn().mockResolvedValue(true);

    await expect(
      cleanupLegacyBrowserState({
        serviceWorker: {
          getRegistrations: vi
            .fn()
            .mockResolvedValue([
              { unregister: unregisterFirst },
              { unregister: unregisterSecond },
            ]),
        },
        cacheStorage: {
          keys: vi.fn().mockResolvedValue(["chirpy-pages", "legacy-assets"]),
          delete: deleteCache,
        },
      }),
    ).resolves.toEqual({
      registrationsFound: 2,
      registrationsUnregistered: 1,
      registrationFailures: 0,
      cachesFound: 2,
      cachesDeleted: 2,
      cacheFailures: 0,
    });

    expect(unregisterFirst).toHaveBeenCalledOnce();
    expect(unregisterSecond).toHaveBeenCalledOnce();
    expect(deleteCache).toHaveBeenNthCalledWith(1, "chirpy-pages");
    expect(deleteCache).toHaveBeenNthCalledWith(2, "legacy-assets");
  });

  it("settles individual failures without blocking the remaining cleanup", async () => {
    const unregisterHealthy = vi.fn().mockResolvedValue(true);
    const deleteCache = vi
      .fn()
      .mockRejectedValueOnce(new Error("locked cache"))
      .mockResolvedValueOnce(true);

    await expect(
      cleanupLegacyBrowserState({
        serviceWorker: {
          getRegistrations: vi.fn().mockResolvedValue([
            {
              unregister: vi
                .fn()
                .mockRejectedValue(new Error("worker already gone")),
            },
            { unregister: unregisterHealthy },
          ]),
        },
        cacheStorage: {
          keys: vi.fn().mockResolvedValue(["locked", "healthy"]),
          delete: deleteCache,
        },
      }),
    ).resolves.toEqual({
      registrationsFound: 2,
      registrationsUnregistered: 1,
      registrationFailures: 1,
      cachesFound: 2,
      cachesDeleted: 1,
      cacheFailures: 1,
    });

    expect(unregisterHealthy).toHaveBeenCalledOnce();
    expect(deleteCache).toHaveBeenCalledTimes(2);
  });
});
