import type { MenuItem } from "@/lib/config/site-config";
import {
  crossSiteHref,
  primaryNavigationItems,
  siteHasSearch,
} from "@/lib/navigation/site-navigation";
import { describe, expect, it } from "vitest";

const searchItem: MenuItem = {
  identifier: "search",
  name: "Search",
  url: "/search/",
};

describe("site navigation", () => {
  it("keeps the blog's five destinations and adds search", () => {
    const items: MenuItem[] = [
      { identifier: "about", name: "About", url: "/about/", weight: 50 },
      { identifier: "posts", name: "Posts", url: "/posts/", weight: 10 },
      { identifier: "series", name: "Series", url: "/series/" },
    ];
    expect(
      primaryNavigationItems(items, "blog", searchItem).map(
        (item) => item.identifier,
      ),
    ).toEqual(["posts", "search", "about"]);
  });

  it("shows the business menu as configured, without search", () => {
    const items: MenuItem[] = [
      { identifier: "inquiry", name: "Inquiry", url: "/#inquiry", weight: 20 },
      { identifier: "offers", name: "Offers", url: "/#offers", weight: 10 },
    ];
    expect(
      primaryNavigationItems(items, "business", searchItem).map(
        (item) => item.identifier,
      ),
    ).toEqual(["offers", "inquiry"]);
    expect(siteHasSearch("business")).toBe(false);
    expect(siteHasSearch("blog")).toBe(true);
  });

  it("links the other site's home in the reader's language", () => {
    const cross: MenuItem = {
      identifier: "business",
      name: "Work with me",
      url: "https://buenhyden.pages.dev/",
    };
    expect(crossSiteHref(cross, "ko", "ko")).toBe(
      "https://buenhyden.pages.dev/",
    );
    expect(crossSiteHref(cross, "en", "ko")).toBe(
      "https://buenhyden.pages.dev/en/",
    );
    expect(
      crossSiteHref(
        { ...cross, url: "https://buenhyden.pages.dev" },
        "en",
        "ko",
      ),
    ).toBe("https://buenhyden.pages.dev/en/");
  });
});
