// @vitest-environment happy-dom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ArticleProse } from "@buenhyden/design-system";
import { afterEach, expect, it, vi } from "vitest";
import { koDictionary } from "@/i18n/ko";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("names the code block controls in the page language", async () => {
  // happy-dom has no layout, and the wrap button shows only when a line overflows.
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(999);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe() {
        this.callback();
      }
      disconnect() {}
    },
  );
  render(
    <ArticleProse
      html={
        '<pre data-max-lines="1" data-source-href="https://example.com/a.ts"><code>a\nb\nc</code></pre>'
      }
      {...koDictionary.prose}
    />,
  );
  expect(screen.getByRole("button", { name: "복사" })).toBeTruthy();
  expect(await screen.findByRole("button", { name: "줄 바꿈" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /^원본 보기/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "전체 3줄 보기" }));
  expect(screen.getByRole("button", { name: "접기" })).toBeTruthy();
});
