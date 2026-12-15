import { describe, expect, it } from "vitest";
import { generatedTilPaginationRoutes } from "../../support/til-pagination-routes";

describe("TIL index routing", () => {
  it("maps every real default and localized pagination artifact while excluding marker-free fallbacks", () => {
    const files = new Map<string, string | readonly string[]>([
      ["/export/til/page", ["3", "2", "404"]],
      [
        "/export/til/page/2/index.html",
        '<main data-surface="til-index">default page two</main>',
      ],
      [
        "/export/til/page/3/index.html",
        '<main data-surface="til-index">default page three</main>',
      ],
      ["/export/til/page/404/index.html", "marker-free fallback"],
      ["/export/en/til/page", ["2", "404"]],
      [
        "/export/en/til/page/2/index.html",
        '<main data-surface="til-index">localized page two</main>',
      ],
      ["/export/en/til/page/404/index.html", "localized marker-free fallback"],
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

    expect(generatedTilPaginationRoutes("/export", fileSystem)).toEqual([
      "/til/page/2/",
      "/til/page/3/",
      "/en/til/page/2/",
    ]);
  });
});
