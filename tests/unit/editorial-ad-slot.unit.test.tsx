// @vitest-environment happy-dom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BlogEditorialAdSlot } from "@/components/EditorialAdSlot";

afterEach(() => {
  cleanup();
});

describe("CLS-Safe BlogEditorialAdSlot Fallback", () => {
  it("renders editorial series recommendation fallback inside reserved min-height container when AdSense client ID is unset", () => {
    const OriginalIO = globalThis.IntersectionObserver;
    class ImmediateIntersectionObserver {
      private cb: IntersectionObserverCallback;
      constructor(cb: IntersectionObserverCallback) {
        this.cb = cb;
      }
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
    vi.stubGlobal("IntersectionObserver", ImmediateIntersectionObserver);

    try {
      const { container } = render(
        <BlogEditorialAdSlot
          variant="article-footer"
          label="추천 및 광고"
          reservedLabel="광고 자리"
          fallbackKicker="추천 시리즈"
          fallbackTitle="AI 에이전트 엔지니어링 시리즈"
          fallbackDescription="MCP, 메모리 경계, 평가 하네스 실전 노트"
          fallbackCtaLabel="시리즈 보기"
          fallbackCtaHref="/ko/archive/?topic=tech"
        />,
      );

      expect(screen.getByText("AI 에이전트 엔지니어링 시리즈")).toBeTruthy();
      const link = screen.getByRole("link", { name: /시리즈 보기/ });
      expect(link.getAttribute("href")).toMatch(
        /^\/ko\/archive\/?\?topic=tech$/,
      );
      expect(container.firstElementChild?.className).toMatch(/min-h-/);
    } finally {
      vi.stubGlobal("IntersectionObserver", OriginalIO);
    }
  });

  it("stays stable without throwing when slot has not entered the viewport", () => {
    const OriginalIO = globalThis.IntersectionObserver;
    class IdleIntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    vi.stubGlobal("IntersectionObserver", IdleIntersectionObserver);

    try {
      const { container } = render(
        <BlogEditorialAdSlot
          variant="article-footer"
          label="추천 및 광고"
          reservedLabel="광고 자리"
          fallbackKicker="추천 시리즈"
          fallbackTitle="오프스크린 안전 폴백"
          fallbackDescription="뷰포트 미진입 시에도 레이아웃 유지"
          fallbackCtaLabel="목록으로"
          fallbackCtaHref="/ko/archive/"
        />,
      );

      expect(container.firstElementChild?.getAttribute("data-ad-mode")).toBe(
        "editorial-fallback",
      );
      expect(container.firstElementChild?.className).toMatch(/min-h-/);
      expect(screen.getByText("추천 시리즈")).toBeTruthy();
      expect(screen.queryByText("오프스크린 안전 폴백")).toBeNull();
    } finally {
      vi.stubGlobal("IntersectionObserver", OriginalIO);
    }
  });

  it("hydrates without a mismatch for a visitor who already consented", async () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    vi.stubEnv("NEXT_PUBLIC_ADSENSE_CLIENT_ID", "ca-pub-test-123456");
    const onRecoverableError = vi.fn();

    try {
      vi.resetModules();
      const { BlogEditorialAdSlot: FreshAdSlot } =
        await import("@/components/EditorialAdSlot");
      const slot = (
        <FreshAdSlot
          label="추천 및 광고"
          reservedLabel="광고 자리"
          fallbackKicker="추천 시리즈"
          fallbackTitle="폴백 제목"
          fallbackDescription="폴백 설명"
          fallbackCtaLabel="더 보기"
          fallbackCtaHref="/ko/archive/"
        />
      );
      const container = document.createElement("div");
      container.innerHTML = renderToString(slot);
      document.body.appendChild(container);
      // The static page already holds the package's slot, not a stand-in.
      expect(container.querySelectorAll("aside")).toHaveLength(1);
      const served = container.querySelector("aside");
      expect(container.firstElementChild?.getAttribute("data-ad-mode")).toBe(
        "editorial-fallback",
      );

      // Stored only now: the build that writes the static page cannot read it.
      window.localStorage.setItem("buenhyden-consent", "granted");

      render(slot, { container, hydrate: true, onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(container.querySelector("aside")).toBe(served);
      expect(container.firstElementChild?.getAttribute("data-ad-mode")).toBe(
        "adsense-lazy",
      );
    } finally {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
      window.localStorage.clear();
    }
  });

  it("pushes adsbygoogle only once across parent re-renders when AdSense client ID is configured", async () => {
    const OriginalIO = globalThis.IntersectionObserver;
    class ImmediateIntersectionObserver {
      private cb: IntersectionObserverCallback;
      constructor(cb: IntersectionObserverCallback) {
        this.cb = cb;
      }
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
    vi.stubGlobal("IntersectionObserver", ImmediateIntersectionObserver);
    vi.stubEnv("NEXT_PUBLIC_ADSENSE_CLIENT_ID", "ca-pub-test-123456");
    window.localStorage.setItem("buenhyden-consent", "granted");
    const pushSpy = vi.fn();
    (
      window as unknown as { adsbygoogle?: { push: typeof pushSpy } }
    ).adsbygoogle = { push: pushSpy };
    const existingScript = document.createElement("script");
    existingScript.dataset.buenhydenAdsense = "true";
    document.head.appendChild(existingScript);

    try {
      vi.resetModules();
      const { BlogEditorialAdSlot: FreshAdSlot } =
        await import("@/components/EditorialAdSlot");

      const { container, rerender } = render(
        <FreshAdSlot
          variant="article-footer"
          adSlotId="slot-01"
          label="추천 및 광고"
          reservedLabel="광고 자리"
          fallbackKicker="추천 시리즈"
          fallbackTitle="폴백 제목"
          fallbackDescription="폴백 설명"
          fallbackCtaLabel="더 보기"
          fallbackCtaHref="/ko/archive/"
        />,
      );

      rerender(
        <FreshAdSlot
          variant="article-footer"
          adSlotId="slot-01"
          label="추천 및 광고"
          reservedLabel="광고 자리"
          fallbackKicker="추천 시리즈 (재렌더)"
          fallbackTitle="폴백 제목"
          fallbackDescription="폴백 설명"
          fallbackCtaLabel="더 보기"
          fallbackCtaHref="/ko/archive/"
        />,
      );

      expect(container.firstElementChild?.getAttribute("data-ad-mode")).toBe(
        "adsense-lazy",
      );
      expect(pushSpy).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllEnvs();
      window.localStorage.clear();
      vi.stubGlobal("IntersectionObserver", OriginalIO);
      delete (window as unknown as { adsbygoogle?: unknown }).adsbygoogle;
      document.querySelector('script[data-buenhyden-adsense="true"]')?.remove();
    }
  });
});
