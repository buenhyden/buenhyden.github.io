import { describe, expect, it } from "vitest";
import { generatedBlogPaginationRoutes } from "../../support/blog-pagination-routes";

describe("Blog index routing", () => {
  it("maps real default and localized pagination artifacts while excluding fallbacks", () => {
    const files = new Map<string, string | readonly string[]>([
      ["/export/blog/page", ["2", "404"]],
      [
        "/export/blog/page/2/index.html",
        '<main data-surface="blog-index">default page</main>',
      ],
      ["/export/blog/page/404/index.html", "fallback 404"],
      ["/export/en/blog/page", ["3", "404"]],
      [
        "/export/en/blog/page/3/index.html",
        '<main data-surface="blog-index">localized page</main>',
      ],
      ["/export/en/blog/page/404/index.html", "localized fallback 404"],
    ]);
    const fixturePath = (artifactPath: string) =>
      artifactPath.replace(/\\/g, "/");
    const fileSystem = {
      exists: (artifactPath: string) => files.has(fixturePath(artifactPath)),
      readDirectory: (directoryPath: string) =>
        files.get(fixturePath(directoryPath)) as readonly string[],
      readFile: (artifactPath: string) =>
        files.get(fixturePath(artifactPath)) as string,
    };

    expect(generatedBlogPaginationRoutes("/export", fileSystem)).toEqual([
      "/blog/page/2/",
      "/en/blog/page/3/",
    ]);
  });
});
