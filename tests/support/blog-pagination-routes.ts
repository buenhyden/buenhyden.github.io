import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const BLOG_INDEX_MARKER = 'data-surface="blog-index"';

const paginationRoots = [
  { artifactSegments: ["blog", "page"], publicPrefix: "/blog/page" },
  { artifactSegments: ["en", "blog", "page"], publicPrefix: "/en/blog/page" },
] as const;

export interface BlogPaginationArtifactFileSystem {
  exists: (artifactPath: string) => boolean;
  readDirectory: (directoryPath: string) => readonly string[];
  readFile: (artifactPath: string) => string;
}

const localFileSystem: BlogPaginationArtifactFileSystem = {
  exists: existsSync,
  readDirectory: readdirSync,
  readFile: (artifactPath) => readFileSync(artifactPath, "utf8"),
};

export function generatedBlogPaginationRoutes(
  outputDirectory = path.resolve(process.cwd(), "out"),
  fileSystem: BlogPaginationArtifactFileSystem = localFileSystem,
) {
  return paginationRoots.flatMap(({ artifactSegments, publicPrefix }) => {
    const pagesDirectory = path.join(outputDirectory, ...artifactSegments);
    if (!fileSystem.exists(pagesDirectory)) return [];

    return fileSystem.readDirectory(pagesDirectory).flatMap((page) => {
      const artifact = path.join(pagesDirectory, page, "index.html");

      return fileSystem.exists(artifact) &&
        fileSystem.readFile(artifact).includes(BLOG_INDEX_MARKER)
        ? [`${publicPrefix}/${page}/`]
        : [];
    });
  });
}

export function isBlogIndexArtifact(html: string) {
  return html.includes(BLOG_INDEX_MARKER);
}
