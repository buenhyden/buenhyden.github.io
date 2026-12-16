import { describe, expect, it } from "vitest";

import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { selectFeaturedPost } from "@/lib/content/scoped-taxonomy";
import { getAllContentPosts } from "@/lib/posts";

describe("home featured publication contract", () => {
  it.each(["ko", "en"] as const)(
    "resolves an optional %s lead from its published corpus",
    async (lang) => {
      const siteConfig = loadSiteConfig();
      const featuredPath = siteConfig.params.home?.featuredPost?.[lang];

      const publishedPosts = (await getAllContentPosts({ lang })).filter(
        (post) => post.section !== "about",
      );
      const featuredPost = selectFeaturedPost(publishedPosts, featuredPath);

      if (siteConfig.params.home?.featuredPost === undefined) {
        expect(featuredPost).toBeNull();
        return;
      }

      expect(featuredPath).toBeTruthy();
      expect(featuredPost).toMatchObject({
        lang,
        urlPath: featuredPath,
        meta: { draft: false },
      });
    },
  );
});
