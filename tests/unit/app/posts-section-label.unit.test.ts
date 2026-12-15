import { describe, expect, it } from "vitest";

import { metadata as postsIndexMetadata } from "@/app/posts/page";
import { generateMetadata as postsPageMetadata } from "@/app/posts/[...slug]/page";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { resolveSectionLabel } from "@/lib/content/scoped-taxonomy";
import { getAvailableSections } from "@/lib/posts";

// The technical-notes section keeps its `/posts/` URL,
// but every screen names it 기술 노트 (Korean) or "Technical notes" (English),
// the label the header, sidebar and mobile menu already render. The expected
// strings are written by hand, not read from the code under test.
describe("technical-notes section label", () => {
  it("resolves the shared section-label map to 기술 노트 and Technical notes", () => {
    expect(resolveSectionLabel("posts", "ko")).toBe("기술 노트");
    expect(resolveSectionLabel("posts", "en")).toBe("Technical notes");
  });

  it("titles the /posts/ index and its paginated pages as technical notes", async () => {
    // The default-language index is the Korean page.
    expect(postsIndexMetadata.title).toBe("기술 노트");
    const paged = await postsPageMetadata({
      params: Promise.resolve({ slug: ["page", "2"] }),
    });
    expect(paged.title).toBe("기술 노트 - 페이지 2");
  });

  it("names the section technical notes in the section list and site menu, keeping the /posts/ URL", () => {
    expect(getAvailableSections()).toContainEqual({
      slug: "posts",
      name: "Technical notes",
    });
    const menu = loadSiteConfig().menus?.main?.find(
      (item) => item.identifier === "posts",
    );
    expect(menu?.name).toBe("Technical notes");
    expect(menu?.url).toBe("/posts/");
  });
});
