"use client";

import { cleanupLegacyBrowserState } from "@/lib/client/legacy-service-worker-cleanup";
import { useEffect } from "react";

export function LegacyServiceWorkerCleanup() {
  useEffect(() => {
    void cleanupLegacyBrowserState({
      serviceWorker: navigator.serviceWorker,
      cacheStorage: window.caches,
    });
  }, []);

  return null;
}
