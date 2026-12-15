import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const webRoot = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(webRoot, rel), "utf8");

/**
 * Comments were configured and parsed for a long time while nothing rendered
 * them. These assertions pin the whole chain so the feature cannot go dark
 * again without a test failing.
 */
describe("comment thread wiring", () => {
  it("keeps the article reader's comment slot", () => {
    const surface = read("src/components/surfaces/article/ArticleSurface.tsx");
    expect(surface).toContain("comments?: React.ReactNode;");
    expect(surface).toContain("{comments}");
  });

  it("resolves the per-post comment flag from frontmatter then site default", () => {
    const page = read("src/components/content/SectionPostPage.tsx");
    expect(page).toContain("showComments:");
    expect(page).toContain("siteConfig.params.showDefault.comments");
  });

  it("renders the giscus thread only when the site supplies a full config", () => {
    const page = read("src/components/content/SectionPostPage.tsx");
    expect(page).toContain(
      'import GiscusComments from "@/components/GiscusComments"',
    );
    expect(page).toMatch(/pageConfig\.showComments\s*&&\s*siteConfig\.giscus/);
  });
});
