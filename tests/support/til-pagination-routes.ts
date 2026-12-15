import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const TIL_INDEX_MARKER = 'data-surface="til-index"';

const paginationRoots = [
  { artifactSegments: ["til", "page"], publicPrefix: "/til/page" },
  { artifactSegments: ["en", "til", "page"], publicPrefix: "/en/til/page" },
] as const;

export interface TilPaginationArtifactFileSystem {
  exists: (artifactPath: string) => boolean;
  readDirectory: (directoryPath: string) => readonly string[];
  readFile: (artifactPath: string) => string;
}

const localFileSystem: TilPaginationArtifactFileSystem = {
  exists: existsSync,
  readDirectory: readdirSync,
  readFile: (artifactPath) => readFileSync(artifactPath, "utf8"),
};

export function generatedTilPaginationRoutes(
  outputDirectory = path.resolve(process.cwd(), "out"),
  fileSystem: TilPaginationArtifactFileSystem = localFileSystem,
) {
  return paginationRoots.flatMap(({ artifactSegments, publicPrefix }) => {
    const pagesDirectory = path.join(outputDirectory, ...artifactSegments);
    if (!fileSystem.exists(pagesDirectory)) return [];

    return [...fileSystem.readDirectory(pagesDirectory)]
      .sort((left, right) => Number(left) - Number(right))
      .flatMap((page) => {
        const artifact = path.join(pagesDirectory, page, "index.html");
        return fileSystem.exists(artifact) &&
          fileSystem.readFile(artifact).includes(TIL_INDEX_MARKER)
          ? [`${publicPrefix}/${page}/`]
          : [];
      });
  });
}

export function isTilIndexArtifact(html: string) {
  return html.includes(TIL_INDEX_MARKER);
}
