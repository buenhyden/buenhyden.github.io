// @vitest-environment happy-dom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { ArticleProse } from "@buenhyden/design-system";
import { afterEach, expect, it, vi } from "vitest";
import { koDictionary } from "@/i18n/ko";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("names the code block controls in the page language", () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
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
  expect(screen.getByRole("button", { name: "전체 3줄 보기" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /^원본 보기/ })).toBeTruthy();
});
