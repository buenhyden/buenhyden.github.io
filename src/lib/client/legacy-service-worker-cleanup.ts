// Removal boundary. This bridge exists only to unregister the service worker
// and drop the caches that shipped before `ec4519cd8`. It is a one-release
// bridge. In the first release that follows a public deployment carrying this
// cleanup, delete this module, `LegacyServiceWorkerCleanup.tsx`, and their two
// dedicated unit tests, then drop the mount from `app/layout.tsx` and its
// assertion in `RootLayout.unit.test.tsx`. Those six files are the whole
// consumer set and there is no behavioral successor. Keeping it past
// that boundary costs every visitor a service-worker and cache-storage probe
// for a registration that can no longer exist.
export interface LegacyCleanupDependencies {
  serviceWorker?: Pick<ServiceWorkerContainer, "getRegistrations">;
  cacheStorage?: Pick<CacheStorage, "keys" | "delete">;
}

export interface LegacyCleanupResult {
  registrationsFound: number;
  registrationsUnregistered: number;
  registrationFailures: number;
  cachesFound: number;
  cachesDeleted: number;
  cacheFailures: number;
}

const emptyLegacyCleanupResult = (): LegacyCleanupResult => ({
  registrationsFound: 0,
  registrationsUnregistered: 0,
  registrationFailures: 0,
  cachesFound: 0,
  cachesDeleted: 0,
  cacheFailures: 0,
});

export async function cleanupLegacyBrowserState({
  serviceWorker,
  cacheStorage,
}: LegacyCleanupDependencies): Promise<LegacyCleanupResult> {
  const result = emptyLegacyCleanupResult();

  if (serviceWorker) {
    try {
      const registrations = await serviceWorker.getRegistrations();
      result.registrationsFound = registrations.length;
      const settled = await Promise.allSettled(
        registrations.map((registration) => registration.unregister()),
      );

      for (const outcome of settled) {
        if (outcome.status === "rejected") {
          result.registrationFailures += 1;
        } else if (outcome.value) {
          result.registrationsUnregistered += 1;
        }
      }
    } catch {
      result.registrationFailures += 1;
    }
  }

  if (cacheStorage) {
    try {
      const keys = await cacheStorage.keys();
      result.cachesFound = keys.length;
      const settled = await Promise.allSettled(
        keys.map((key) => cacheStorage.delete(key)),
      );

      for (const outcome of settled) {
        if (outcome.status === "rejected") {
          result.cacheFailures += 1;
        } else if (outcome.value) {
          result.cachesDeleted += 1;
        }
      }
    } catch {
      result.cacheFailures += 1;
    }
  }

  return result;
}
