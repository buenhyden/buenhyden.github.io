import { beforeEach, describe, expect, it, vi } from "vitest";

const { sourceParams } = vi.hoisted(() => ({ sourceParams: vi.fn() }));

vi.mock("@/lib/content/routing", () => ({
  getStaticParamsByAttribute: sourceParams,
}));
vi.mock("@/components/content/SectionPostPage", () => ({
  renderSectionPostPage: vi.fn(),
}));
vi.mock("@/lib/content/about-page", () => ({
  renderAboutProjectsIndexPage: vi.fn(),
}));
vi.mock("@/lib/config/site-config-loader", () => ({ loadSiteConfig: vi.fn() }));
vi.mock("@/lib/content/editorial-selection", () => ({ isSelected: vi.fn() }));
vi.mock("@/lib/posts", () => ({ getSectionPostBySlug: vi.fn() }));
vi.mock("@/lib/content/post-og-media", () => ({
  resolvePostOgImages: vi.fn(),
}));

import { generateStaticParams } from "@/app/about/[...slug]/page";

beforeEach(() => sourceParams.mockReset());

describe("about subpage static params", () => {
  it("preserves every supplied subpage and emits no unsupported route", async () => {
    sourceParams.mockReturnValue([
      { slug: [] },
      { slug: ["projects"] },
      { slug: ["experience", "selected-role"] },
      { slug: ["custom-source-page"] },
    ]);

    expect((await generateStaticParams()).map(({ slug }) => slug)).toEqual([
      ["projects"],
      ["experience", "selected-role"],
      ["custom-source-page"],
    ]);
    expect(sourceParams).toHaveBeenCalledWith("about");
  });

  it("emits no subpages when the source supplies none", async () => {
    sourceParams.mockReturnValue([]);

    expect(await generateStaticParams()).toEqual([]);
    expect(sourceParams).toHaveBeenCalledWith("about");
  });
});
