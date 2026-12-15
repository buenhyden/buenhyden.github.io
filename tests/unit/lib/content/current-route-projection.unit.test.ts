import { describe, expect, it } from "vitest";
import { projectPostsRoute } from "../../../../src/lib/content/current-route-projection";

describe("current Posts projection", () => {
  it("projects roots and locale-specific source slugs", () => {
    expect(projectPostsRoute({ slug: "", lang: "ko", isRoot: true })).toBe("/posts/");
    expect(projectPostsRoute({ slug: "", lang: "en", isRoot: true })).toBe("/en/posts/");
    expect(projectPostsRoute({ slug: "current-ko", lang: "ko", isRoot: false })).toBe("/posts/entries/current-ko/");
    expect(projectPostsRoute({ slug: "current-en", lang: "en", isRoot: false })).toBe("/en/posts/entries/current-en/");
  });
  it.each(["", "한글", "../private", "%2e%2e", "a/b", "CAPS", "two--hyphens"])("rejects unsafe slug %s", (slug) => {
    expect(() => projectPostsRoute({ slug, lang: "ko", isRoot: false })).toThrow(/slug/);
  });
});
