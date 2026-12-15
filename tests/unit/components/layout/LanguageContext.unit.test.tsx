import { act, render, waitFor } from "@testing-library/react";
import React from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";

let pathname = "/blog/coding-test-preparation/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

import {
  LanguageProvider,
  resolveLanguageFromPath,
  useLanguage,
} from "@/components/layout/LanguageContext";

function RecoveryFixture() {
  const { language } = useLanguage();
  return (
    <main
      data-surface="recovery"
      data-recovery-state="not-found"
      lang={language}
    >
      {language === "ko" ? "페이지를 찾을 수 없습니다" : "Page not found"}
    </main>
  );
}

function LanguageFixture() {
  const { language } = useLanguage();
  return <p>{language}</p>;
}

describe("LanguageProvider document language", () => {
  it("hydrates a default-language static 404 at an English URL and then restores English", async () => {
    pathname = "/";
    document.documentElement.lang = "ko";
    const tree = (
      <LanguageProvider defaultLanguage="ko" supportedLanguages={["ko", "en"]}>
        <RecoveryFixture />
      </LanguageProvider>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(tree);
    document.body.appendChild(container);
    pathname = "/en/archives/";
    const errors: unknown[] = [];
    let root: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(container, tree, {
        onRecoverableError: (error) => errors.push(error),
      });
      await Promise.resolve();
    });
    expect(errors).toEqual([]);
    await waitFor(() => expect(container).toHaveTextContent("Page not found"));
    expect(document.documentElement.lang).toBe("en");
    await act(async () => root.unmount());
    container.remove();
  });
  it("resolves normalized locale prefixes", () => {
    expect(resolveLanguageFromPath("/en/blog/post/", "ko", ["ko", "en"])).toBe(
      "en",
    );
    expect(resolveLanguageFromPath("/blog/post/", "ko", ["ko", "en"])).toBe(
      "ko",
    );
  });

  it("hydrates normal English pages without a recovery marker", async () => {
    pathname = "/en/blog/";
    const tree = (
      <LanguageProvider defaultLanguage="ko" supportedLanguages={["ko", "en"]}>
        <LanguageFixture />
      </LanguageProvider>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(tree);
    document.body.appendChild(container);
    const errors: unknown[] = [];
    let root: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(container, tree, {
        onRecoverableError: (error) => errors.push(error),
      });
      await Promise.resolve();
    });
    expect(errors).toEqual([]);
    expect(container).toHaveTextContent("en");
    await act(async () => root.unmount());
    container.remove();
  });

  it("ignores an unsupported recovery marker language", async () => {
    pathname = "/en/archives/";
    const marker = document.createElement("section");
    marker.setAttribute("data-surface", "recovery");
    marker.setAttribute("data-recovery-state", "not-found");
    marker.lang = "invalid";
    document.body.appendChild(marker);
    const view = render(
      <LanguageProvider defaultLanguage="ko" supportedLanguages={["ko", "en"]}>
        <LanguageFixture />
      </LanguageProvider>,
    );
    await waitFor(() => expect(view.container).toHaveTextContent("en"));
    view.unmount();
    marker.remove();
  });

  it("synchronizes html lang when locale routes change", async () => {
    pathname = "/blog/coding-test-preparation/";
    const view = render(
      <LanguageProvider defaultLanguage="ko" supportedLanguages={["ko", "en"]}>
        <span />
      </LanguageProvider>,
    );
    await waitFor(() => expect(document.documentElement.lang).toBe("ko"));
    pathname = "/en/blog/coding-test-preparation/";
    view.rerender(
      <LanguageProvider defaultLanguage="ko" supportedLanguages={["ko", "en"]}>
        <span />
      </LanguageProvider>,
    );
    await waitFor(() => expect(document.documentElement.lang).toBe("en"));
  });
});
