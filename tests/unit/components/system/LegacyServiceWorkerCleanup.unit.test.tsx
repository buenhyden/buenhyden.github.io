import { LegacyServiceWorkerCleanup } from "@/components/system/LegacyServiceWorkerCleanup";
import { cleanupLegacyBrowserState } from "@/lib/client/legacy-service-worker-cleanup";
import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/client/legacy-service-worker-cleanup", () => ({
  cleanupLegacyBrowserState: vi.fn().mockResolvedValue({
    registrationsFound: 0,
    registrationsUnregistered: 0,
    registrationFailures: 0,
    cachesFound: 0,
    cachesDeleted: 0,
    cacheFailures: 0,
  }),
}));

describe("LegacyServiceWorkerCleanup", () => {
  beforeEach(() => {
    vi.mocked(cleanupLegacyBrowserState).mockClear();
  });

  it("invokes cleanup once while rendering no visible output", async () => {
    const { container } = render(<LegacyServiceWorkerCleanup />);

    expect(container).toBeEmptyDOMElement();
    await waitFor(() => {
      expect(cleanupLegacyBrowserState).toHaveBeenCalledOnce();
    });
    expect(cleanupLegacyBrowserState).toHaveBeenCalledWith({
      serviceWorker: navigator.serviceWorker,
      cacheStorage: window.caches,
    });
  });
});
