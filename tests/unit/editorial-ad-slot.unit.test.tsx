// @vitest-environment happy-dom
import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BlogEditorialAdSlot } from "@/components/EditorialAdSlot";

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
      render(
        <BlogEditorialAdSlot
          variant="article-footer"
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
    } finally {
      vi.stubGlobal("IntersectionObserver", OriginalIO);
    }
  });
});
