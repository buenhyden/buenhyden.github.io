import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import {
  buildLocalizedRouteAvailability,
  type LocalizedRouteAvailability,
} from "@/lib/content/localized-route-availability";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  pathname: "/blog/shared/",
  language: "ko",
  push: vi.fn(),
  setLanguage: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: () => ({
    language: mocks.language,
    defaultLanguage: "ko",
    setLanguage: mocks.setLanguage,
    supportedLanguages: ["ko", "en"],
  }),
}));

const availability: LocalizedRouteAvailability = {
  schemaVersion: 1,
  defaultLanguage: "ko",
  routes: {
    "blog/shared": {
      section: "blog",
      locales: {
        ko: "/blog/shared/",
        en: "/en/blog/shared/",
      },
    },
    "posts/korean-only": {
      section: "posts",
      locales: {
        ko: "/posts/korean-only/",
      },
    },
  },
};

describe("LanguageSwitcher", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    mocks.push.mockReset();
    mocks.setLanguage.mockReset();
    mocks.pathname = "/blog/shared/";
    mocks.language = "ko";
  });

  it("moves only to a generated localized route", () => {
    render(<LanguageSwitcher availability={availability} />);

    fireEvent.click(screen.getByRole("button", { name: "en" }));

    expect(mocks.setLanguage).toHaveBeenCalledWith("en");
    expect(mocks.push).toHaveBeenCalledWith("/en/blog/shared/");
  });

  it("preserves search conditions and hash on an available search language switch", () => {
    mocks.pathname = "/search/";
    window.history.replaceState(
      {},
      "",
      "/search/?q=alpha&area=security&x=1&x=2#results",
    );
    const generated = buildLocalizedRouteAvailability(
      {},
      {
        defaultLanguage: "ko",
        supportedLanguages: ["ko", "en"],
        profile: "production",
        areaSlugs: [],
      },
    );
    render(<LanguageSwitcher availability={generated} />);
    fireEvent.click(screen.getByRole("button", { name: "en" }));
    expect(mocks.push).toHaveBeenCalledWith(
      "/en/search/?q=alpha&area=security&x=1&x=2#results",
    );
    window.history.replaceState({}, "", "/");
  });

  it("preserves English search state on the return to Korean", () => {
    mocks.pathname = "/en/search/";
    mocks.language = "en";
    window.history.replaceState(
      {},
      "",
      "/en/search/?q=hello&view=security&x=1&x=2#results",
    );
    const generated = buildLocalizedRouteAvailability(
      {},
      {
        defaultLanguage: "ko",
        supportedLanguages: ["ko", "en"],
        profile: "production",
        areaSlugs: [],
      },
    );
    render(<LanguageSwitcher availability={generated} />);
    fireEvent.click(screen.getByRole("button", { name: "ko" }));
    expect(mocks.push).toHaveBeenCalledWith(
      "/search/?q=hello&view=security&x=1&x=2#results",
    );
    window.history.replaceState({}, "", "/");
  });

  it.each([
    ["/search/", "ko", "en", "/en/search/"],
    ["/en/search/", "en", "ko", "/search/"],
    ["/series/", "ko", "en", "/en/series/"],
    ["/en/series/", "en", "ko", "/series/"],
    ["/tags/", "ko", "en", "/en/tags/"],
    ["/en/tags/", "en", "ko", "/tags/"],
    ["/categories/", "ko", "en", "/en/categories/"],
    ["/en/categories/", "en", "ko", "/categories/"],
    ["/posts/areas/security/", "ko", "en", "/en/posts/areas/security/"],
    ["/en/posts/areas/security/", "en", "ko", "/posts/areas/security/"],
  ])(
    "uses generated app availability at %s",
    (pathname, language, target, href) => {
      mocks.pathname = pathname;
      mocks.language = language;
      const generated = buildLocalizedRouteAvailability(
        {},
        {
          defaultLanguage: "ko",
          supportedLanguages: ["ko", "en"],
          profile: "production",
          areaSlugs: ["security"],
        },
      );
      render(<LanguageSwitcher availability={generated} />);
      fireEvent.click(screen.getByRole("button", { name: target }));
      expect(mocks.setLanguage).toHaveBeenCalledWith(target);
      expect(mocks.push).toHaveBeenCalledWith(href);
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    },
  );

  it("discloses a missing translation and offers the localized section", () => {
    mocks.pathname = "/posts/korean-only/";
    render(<LanguageSwitcher availability={availability} />);

    fireEvent.click(screen.getByRole("button", { name: "en" }));

    expect(mocks.setLanguage).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "English translation unavailable",
    );
    expect(
      screen.getByRole("link", {
        name: "Browse English technical notes",
      }),
    ).toHaveAttribute("href", "/en/posts/");

    fireEvent.click(
      screen.getByRole("button", { name: "Dismiss translation notice" }),
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("dismisses the missing-translation notice with Escape", () => {
    mocks.pathname = "/posts/korean-only/";
    render(<LanguageSwitcher availability={availability} />);

    fireEvent.click(screen.getByRole("button", { name: "en" }));
    expect(screen.getByRole("status")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("retries the generated availability index after a transient load error", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("temporary failure"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => availability,
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<LanguageSwitcher />);

    fireEvent.click(screen.getByRole("button", { name: "en" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Could not verify the English route",
    );
    expect(
      screen.getByRole("link", { name: "Open the English notebook" }),
    ).toHaveAttribute("href", "/en/");

    fireEvent.click(
      screen.getByRole("button", { name: "Retry English route" }),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(mocks.setLanguage).toHaveBeenCalledWith("en");
    expect(mocks.push).toHaveBeenCalledWith("/en/blog/shared/");
  });
});
