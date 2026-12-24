// @vitest-environment happy-dom
import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const CONSENT_KEY = "buenhyden-consent";
const adScript = () =>
  document.querySelector('script[data-buenhyden-adsense="true"]');

class ImmediateIntersectionObserver {
  constructor(private cb: IntersectionObserverCallback) {}
  observe(target: Element) {
    this.cb(
      [{ isIntersecting: true, target } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

async function renderPage(clientId: string) {
  vi.stubEnv("NEXT_PUBLIC_ADSENSE_CLIENT_ID", clientId);
  vi.resetModules();
  const { AdConsentControl } = await import("@/components/AdConsent");
  const { BlogEditorialAdSlot } = await import("@/components/EditorialAdSlot");
  const { container } = render(
    <>
      <BlogEditorialAdSlot
        label="추천 및 광고"
        reservedLabel="광고 자리"
        fallbackKicker="추천 시리즈"
        fallbackTitle="폴백 제목"
        fallbackDescription="폴백 설명"
        fallbackCtaLabel="더 보기"
        fallbackCtaHref="/ko/archive/"
      />
      <AdConsentControl title="광고 동의" label="동의합니다" hint="안내" />
    </>,
  );
  return () => container.firstElementChild?.getAttribute("data-ad-mode");
}

describe("AdSense consent", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", ImmediateIntersectionObserver);
    // Keep the test offline: the script element is recorded, never fetched.
    const append = document.head.appendChild.bind(document.head);
    vi.spyOn(document.head, "appendChild").mockImplementation((node) => {
      if (node instanceof HTMLScriptElement) node.removeAttribute("src");
      return append(node);
    });
  });

  afterEach(() => {
    cleanup();
    adScript()?.remove();
    window.localStorage.clear();
    delete (window as unknown as { adsbygoogle?: unknown }).adsbygoogle;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each([null, "denied", "true"])(
    "loads no ad script when the stored choice is %s",
    async (stored) => {
      if (stored) window.localStorage.setItem(CONSENT_KEY, stored);
      const mode = await renderPage("ca-pub-test");

      expect(mode()).toBe("editorial-fallback");
      expect(adScript()).toBeNull();
      expect(screen.getByText("폴백 제목")).toBeTruthy();
    },
  );

  it("loads ads after the visitor agrees and reloads the page on withdrawal", async () => {
    const reload = vi
      .spyOn(window.location, "reload")
      .mockImplementation(() => {});
    const mode = await renderPage("ca-pub-test");
    const checkbox = screen.getByRole("checkbox", { name: "동의합니다" });

    fireEvent.click(checkbox);
    await waitFor(() => expect(adScript()).not.toBeNull());
    expect(mode()).toBe("adsense-lazy");
    expect(window.localStorage.getItem(CONSENT_KEY)).toBe("granted");

    fireEvent.click(checkbox);
    expect(mode()).toBe("editorial-fallback");
    expect(window.localStorage.getItem(CONSENT_KEY)).toBeNull();
    expect(reload).toHaveBeenCalled();
  });

  it("does not take a click on the explanation as consent", async () => {
    const mode = await renderPage("ca-pub-test");
    const group = screen.getByRole("group");
    const hint = document.getElementById(
      group.getAttribute("aria-describedby")!,
    );

    fireEvent.click(hint!);
    expect(window.localStorage.getItem(CONSENT_KEY)).toBeNull();
    expect(mode()).toBe("editorial-fallback");
  });

  it.each(["storage", "pageshow"])(
    "reloads a page that already runs ads when a %s event reveals withdrawal elsewhere",
    async (type) => {
      const reload = vi
        .spyOn(window.location, "reload")
        .mockImplementation(() => {});
      window.localStorage.setItem(CONSENT_KEY, "granted");
      await renderPage("ca-pub-test");
      await waitFor(() => expect(adScript()).not.toBeNull());
      // The script outlives the slot after client-side navigation.
      cleanup();

      window.dispatchEvent(new Event(type));
      expect(reload).not.toHaveBeenCalled();

      window.localStorage.removeItem(CONSENT_KEY);
      window.dispatchEvent(new Event(type));
      expect(reload).toHaveBeenCalled();
    },
  );

  it("re-reads consent when a page whose ads never loaded is restored", async () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class extends ImmediateIntersectionObserver {
        observe() {}
      },
    );
    window.localStorage.setItem(CONSENT_KEY, "granted");
    const mode = await renderPage("ca-pub-test");
    expect(mode()).toBe("adsense-lazy");
    expect(adScript()).toBeNull();

    window.localStorage.removeItem(CONSENT_KEY);
    fireEvent(window, new Event("pageshow"));
    expect(mode()).toBe("editorial-fallback");
  });

  it("withdraws consent even when storage refuses writes", async () => {
    vi.spyOn(window.location, "reload").mockImplementation(() => {});
    window.localStorage.setItem(CONSENT_KEY, "granted");
    const mode = await renderPage("ca-pub-test");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });

    fireEvent.click(screen.getByRole("checkbox", { name: "동의합니다" }));
    expect(window.localStorage.getItem(CONSENT_KEY)).toBeNull();
    expect(mode()).toBe("editorial-fallback");
  });

  it("falls back on every page when the ad script is blocked", async () => {
    window.localStorage.setItem(CONSENT_KEY, "granted");
    for (let page = 0; page < 2; page += 1) {
      const mode = await renderPage("ca-pub-test");
      await waitFor(() => expect(adScript()).not.toBeNull());
      fireEvent.error(adScript()!);
      await waitFor(() => expect(mode()).toBe("editorial-fallback"));
      expect(adScript()).toBeNull();
      cleanup();
    }
  });

  it("shows no control and ignores a stored choice while ads are not configured", async () => {
    window.localStorage.setItem(CONSENT_KEY, "granted");
    const mode = await renderPage("");

    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(mode()).toBe("editorial-fallback");
    expect(adScript()).toBeNull();
  });

  it("names the waiting slot in the page language", async () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class extends ImmediateIntersectionObserver {
        observe() {}
      },
    );
    window.localStorage.setItem(CONSENT_KEY, "granted");
    await renderPage("ca-pub-test-123456");
    expect(screen.getByText("광고 자리")).toBeTruthy();
    expect(
      screen.getByRole("complementary", { name: "추천 및 광고" }),
    ).toBeTruthy();
    const { koDictionary } = await import("@/i18n/ko");
    expect(koDictionary.reader.adReservedLabel).toMatch(/[가-힣]/);
  });
});
