import { describe, expect, it } from "vitest";
import { getPageConfig } from "@/components/content/SectionPostPage";
import type { SiteConfig } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";

const siteWith = (comments?: boolean) =>
  ({
    params: { showDefault: { comments } },
  }) as unknown as SiteConfig;

describe("getPageConfig showComments", () => {
  it("lets frontmatter comments override the site default either way", () => {
    expect(
      getPageConfig({ comments: false }, siteWith(true)).showComments,
    ).toBe(false);
    expect(
      getPageConfig({ comments: true }, siteWith(false)).showComments,
    ).toBe(true);
  });

  it("falls back to the site default, then false, when comments is absent or not a boolean", () => {
    expect(getPageConfig({}, siteWith(true)).showComments).toBe(true);
    expect(getPageConfig({}, siteWith(undefined)).showComments).toBe(false);
    expect(
      getPageConfig({ comments: "false" }, siteWith(true)).showComments,
    ).toBe(true);
  });
});

describe("getPageConfig TOC settings", () => {
  const withToc = (enabled: unknown, tocOpen: unknown) => ({
    params: { showDefault: { toc: { enabled, tocOpen } } },
  }) as unknown as SiteConfig;

  it.each(["development", "production", "test"] as const)("retains authored overrides with actual %s config", (env) => {
    const config = loadSiteConfig({ env });
    expect(getPageConfig({ toc: true }, config).showToc).toBe(true);
    expect(getPageConfig({ toc: false }, config).showToc).toBe(false);
    expect(getPageConfig({}, config).tocOpen).toBe(false);
  });

  it("distinguishes global automatic eligibility from authored opt-in", () => {
    expect(getPageConfig({}, withToc(false, true))).toMatchObject({ tocEnabled: false, showToc: undefined, tocOpen: true });
    expect(getPageConfig({ toc: true }, withToc(false, false)).showToc).toBe(true);
    expect(getPageConfig({ toc: false }, withToc(true, true)).showToc).toBe(false);
  });

  it("accepts only boolean page overrides and global values", () => {
    expect(getPageConfig({ toc: "false", params: { tocOpen: "true" } }, withToc(false, false))).toMatchObject({ showToc: undefined, tocEnabled: false, tocOpen: false });
    expect(getPageConfig({ params: { tocOpen: false } }, withToc(true, true)).tocOpen).toBe(false);
    expect(getPageConfig({ params: { tocOpen: true } }, withToc(true, false)).tocOpen).toBe(true);
    expect(getPageConfig({}, withToc("false", "true"))).toMatchObject({ tocEnabled: true, tocOpen: false });
  });
});
