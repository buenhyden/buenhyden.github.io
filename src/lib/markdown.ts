import {
  REPO_ROOT,
  IMAGES_ROOT,
} from "../../scripts/lib/workspace/repository-layout.mjs";
import {
  buildWikilinkIndex,
  resolveWikilink,
  WIKILINK,
  wikilinksToText,
} from "../../scripts/lib/content/wikilinks.mjs";
import { assertAuthoredImageSource } from "../../scripts/lib/content/authored-image-policy.mjs";
import routeMapData from "@/generated/route-map.json";
import rehypeShiki from "@shikijs/rehype";
import type { Element, Root } from "hast";
import path from "node:path";
import { createHash } from "node:crypto";
import rehypeKatex from "rehype-katex";
import rehypeStringify from "rehype-stringify";
import remarkRehype from "remark-rehype";
import { bundledLanguages, type BundledLanguage } from "shiki";
import { unified } from "unified";
import type { Node } from "unist";
import { visit } from "unist-util-visit";
import { loadSiteConfig } from "./config/site-config-loader.ts";
import { editorialProfile } from "./content/editorial-selection.ts";
import type {
  AssetResolutionConfig,
  ImageOptimizationConfig,
} from "./config/site-config.ts";
import {
  buildPictureSources,
  normalizeImageOptimizationConfig,
} from "./media/image-optimization.ts";
import {
  readContainedAsset,
  resolveContainedAsset,
} from "./media/asset-path.ts";
import {
  prepareAuthoredMarkdownAst,
  type AuthoredYoutube,
} from "./markdown/authored-ast.ts";
import {
  DECORATIVE_ALT,
  mediaCreditNode,
  type MediaEntry,
} from "./markdown/media-credit.ts";

import type { RouteNode } from "./posts";
import type { LanguageCode } from "./config/site-config";
import {
  adaptCurrentLinks,
  type CurrentLinkContext,
  type CurrentLinkDiagnostic,
} from "./markdown/current-links";
import { projectPresentedAnchors } from "./markdown/anchors";
import { defaultHandlers } from "mdast-util-to-hast";

let cachedImageOptimizationConfig: ImageOptimizationConfig | null = null;
let cachedAssetResolutionConfig: AssetResolutionConfig | null = null;

function getImageOptimizationConfig(): ImageOptimizationConfig {
  if (cachedImageOptimizationConfig) return cachedImageOptimizationConfig;
  cachedImageOptimizationConfig = normalizeImageOptimizationConfig(
    loadSiteConfig().params.imageOptimization,
  );
  return cachedImageOptimizationConfig;
}

function getAssetResolutionConfig(): AssetResolutionConfig {
  if (cachedAssetResolutionConfig) return cachedAssetResolutionConfig;
  const params = loadSiteConfig().params;
  cachedAssetResolutionConfig = {
    mode: params.assetResolution?.mode ?? "local-first",
    globalRoots: params.assetResolution?.globalRoots ?? ["images", "media"],
    allowSiblingAssets: params.assetResolution?.allowSiblingAssets ?? true,
  };
  return cachedAssetResolutionConfig;
}

function toClassNameArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }
  if (typeof value === "string" && value.trim().length > 0) {
    return [value];
  }
  return [];
}

function mergeClassNames(node: Element, classNames: string[]) {
  const existing = new Set(toClassNameArray(node.properties?.className));
  classNames.forEach((className) => existing.add(className));
  node.properties = {
    ...(node.properties || {}),
    className: Array.from(existing),
  };
}

function rehypeOptimizedImages(
  imageOptimizationConfig: ImageOptimizationConfig,
) {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName === "img" && node.properties) {
        const src = node.properties.src as string;
        const pictureSources = buildPictureSources(
          src,
          imageOptimizationConfig,
        );
        if (pictureSources.length > 0) {
          // Change current img to picture wrapper
          const originalImg = { ...node };
          if (originalImg.properties) {
            originalImg.properties.className = [
              "w-full",
              "h-auto",
              ...((originalImg.properties.className as string[]) || []),
            ];
          }

          node.tagName = "picture";
          node.properties = {};
          node.children = [
            ...pictureSources.map((source) => ({
              type: "element" as const,
              tagName: "source",
              properties: { srcSet: source.srcSet, type: source.type },
              children: [],
            })),
            originalImg,
          ];

          return "skip";
        }
      }
    });
  };
}

function rehypeArchiveContent() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (!node.properties) {
        node.properties = {};
      }

      if (node.tagName === "picture") {
        mergeClassNames(node, ["notebook-media-frame"]);
      }

      if (node.tagName === "img") {
        mergeClassNames(node, ["notebook-media-image"]);
        if (!node.properties.loading) {
          node.properties.loading = "lazy";
        }
        if (!node.properties.decoding) {
          node.properties.decoding = "async";
        }
      }

      if (node.tagName === "figure") {
        mergeClassNames(node, ["notebook-figure"]);
      }

      if (node.tagName === "figcaption") {
        mergeClassNames(node, ["notebook-figcaption"]);
      }
    });
  };
}

function slugifyPathSegment(seg: string): string {
  const result = seg
    .toLowerCase()
    .replace(/^\d{1,2}[\s.-]+/, "")
    .replace(/&/g, "and")
    .replace(/[ _]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .trim()
    .replace(/^-+|-+$/g, "");
  return result.length > 0
    ? result
    : seg
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "-")
        .replace(/-{2,}/g, "-")
        .replace(/^-+|-+$/g, "") || "unnamed";
}

function toSluggedMediaPath(contentRoot: string, absolutePath: string): string {
  const relativeAssetPath = path.relative(contentRoot, absolutePath);
  const assetDir = path.dirname(relativeAssetPath);
  const imageName = encodeURIComponent(path.basename(absolutePath));
  const sluggedDir = assetDir
    .split(path.sep)
    .filter(Boolean)
    .map(slugifyPathSegment)
    .join("/");

  return sluggedDir.length > 0
    ? `/media/${sluggedDir}/${imageName}`.replace(/\/+/g, "/")
    : `/media/${imageName}`;
}

interface ResolvedAsset {
  url: string;
  filePath: string;
  sourceRoot: string;
}

function resolveContentRelativeAsset(
  repoRoot: string,
  sourceDir: string,
  rawSrc: string,
  allowSiblingAssets: boolean,
): ResolvedAsset | null {
  const contentRoot = path.join(repoRoot, "content");
  const normalizedSrc = rawSrc.replace(/^\.\/+/, "");

  const candidatePaths = new Set<string>();

  if (allowSiblingAssets) {
    candidatePaths.add(path.resolve(sourceDir, rawSrc));
  }

  candidatePaths.add(path.resolve(sourceDir, normalizedSrc));

  for (const candidate of candidatePaths) {
    if (!resolveContainedAsset(contentRoot, candidate)) continue;
    return {
      url: toSluggedMediaPath(contentRoot, candidate),
      filePath: candidate,
      sourceRoot: contentRoot,
    };
  }

  return null;
}

function resolveGlobalAsset(
  repoRoot: string,
  rawSrc: string,
  globalRoots: string[],
): ResolvedAsset | null {
  if (rawSrc.includes("\\")) return null;
  const normalizedSrc = path.posix.normalize(rawSrc.replace(/^\.\/+/, ""));
  if (/^\/?(?:images\/)?thumbnails\//iu.test(normalizedSrc)) return null;

  for (const root of globalRoots) {
    const absoluteRoot =
      root === "images" ? IMAGES_ROOT : path.join(repoRoot, root);
    const candidate = path.join(absoluteRoot, normalizedSrc);
    if (!resolveContainedAsset(absoluteRoot, candidate)) continue;

    const relativeAssetPath = path.relative(absoluteRoot, candidate);
    const publicRoot = root === "media" ? "/media" : `/${root}`;
    const publicPath = `${publicRoot}/${relativeAssetPath.split(path.sep).join("/")}`;
    return {
      url: publicPath
        .replace(/\/+/g, "/")
        .split("/")
        .map(encodeURIComponent)
        .join("/"),
      filePath: candidate,
      sourceRoot: absoluteRoot,
    };
  }

  return null;
}

/* Intrinsic-size probing keeps article images CLS-free: width/height attrs
   let the browser reserve the aspect ratio while CSS (`h-auto`) keeps the
   rendered size fluid. Cached dimensions belong to the exact inspected bytes. */
const imageDimensionCache = new Map<
  string,
  { fingerprint: string; dimensions: { width: number; height: number } | null }
>();

async function probeImageDimensions(
  filePath: string,
  sourceRoot: string,
): Promise<{ width: number; height: number } | null> {
  let dimensions: { width: number; height: number } | null = null;
  try {
    const bytes = readContainedAsset(sourceRoot, filePath);
    const fingerprint = createHash("sha256").update(bytes).digest("hex");
    const cached = imageDimensionCache.get(filePath);
    if (cached?.fingerprint === fingerprint) return cached.dimensions;
    const sharp = (await import("sharp")).default;
    const metadata = await sharp(bytes).metadata();
    if (metadata.width && metadata.height) {
      dimensions = { width: metadata.width, height: metadata.height };
    }
    imageDimensionCache.set(filePath, { fingerprint, dimensions });
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ERR_UNSAFE_ASSET_REFERENCE"
    )
      throw error;
    // Unreadable or unsupported file: ship the image without dimensions
    // rather than failing the whole markdown build.
    dimensions = null;
  }

  return dimensions;
}

function rehypeImageResolution(
  sourceDir: string,
  { media, lang }: { media?: readonly MediaEntry[]; lang?: string } = {},
) {
  return async (tree: Root) => {
    const pendingDimensionProbes: Array<{
      node: Element;
      filePath: string;
      sourceRoot: string;
    }> = [];

    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName === "a" && typeof node.properties?.href === "string") {
        const href = node.properties.href;
        const [target] = href.split(/[?#]/u);
        if (!target) return;
        if (/^[a-z]:/iu.test(target))
          throw new TypeError("Unsafe local asset path.");
        if (/^[a-z][a-z0-9+.-]*:/iu.test(target)) return;
        const source = decodeURIComponent(target);
        if (source.includes(":"))
          throw new TypeError("Unsafe local asset path.");
        if (
          /\.md$/iu.test(source) ||
          /^(?:[a-z][a-z0-9+.-]*:|\/)/iu.test(source)
        )
          return;
        const assetResolution = getAssetResolutionConfig();
        const order =
          assetResolution.mode === "global-first"
            ? ["global", "local"]
            : ["local", "global"];
        for (const mode of order) {
          const resolved =
            mode === "local"
              ? resolveContentRelativeAsset(
                  REPO_ROOT,
                  sourceDir,
                  source,
                  assetResolution.allowSiblingAssets ?? true,
                )
              : resolveGlobalAsset(
                  REPO_ROOT,
                  source,
                  assetResolution.globalRoots ?? ["images", "media"],
                );
          if (!resolved) continue;
          node.properties.href = resolved.url + href.slice(target.length);
          // Only the contained file resolver can attest this non-route link.
          node.data = { ...node.data, resolvedAssetHref: node.properties.href };
          return;
        }
        return;
      }
      if (node.tagName !== "img" || !node.properties) return;
      for (const value of [
        node.properties.src,
        node.properties.alt,
        node.properties.title,
      ]) {
        if (typeof value !== "string") continue;
        const roots = authoredPrivateRoots(value);
        if (roots.length)
          throw new Error(
            "private Vault reference in authored media (" +
              roots.join(", ") +
              ")",
          );
      }
      // R2: "decorative" marks an image screen readers should skip.
      if (
        typeof node.properties.alt === "string" &&
        node.properties.alt.trim() === DECORATIVE_ALT
      )
        node.properties.alt = "";

      const rawSrc = node.properties.src as string;
      if (!rawSrc) return;
      assertAuthoredImageSource(rawSrc);
      // Approved URI schemes may carry binary payloads, not local UTF-8 paths.
      if (/^[a-z][a-z0-9+.-]*:/iu.test(rawSrc)) return;
      // remark-rehype encodes delimited/escaped Markdown image destinations.
      // Match the selector's single decode before resolving a filesystem path.
      const src = decodeURIComponent(rawSrc.split("#")[0]);
      if (
        !/^[a-z][a-z0-9+.-]*:/iu.test(src) &&
        decodeURIComponent(rawSrc.split(/[?#]/u)[0]).includes(":")
      )
        throw new TypeError("Unsafe local asset path.");

      if (!src || /^[a-z][a-z0-9+.-]*:/i.test(src) || src.startsWith("/")) {
        return;
      }

      const repoRoot = REPO_ROOT;
      const assetResolution = getAssetResolutionConfig();
      const globalRoots = assetResolution.globalRoots ?? ["images", "media"];
      const preferredOrder =
        assetResolution.mode === "global-first"
          ? ["global", "local"]
          : ["local", "global"];

      for (const mode of preferredOrder) {
        const resolved =
          mode === "local"
            ? resolveContentRelativeAsset(
                repoRoot,
                sourceDir,
                src,
                assetResolution.allowSiblingAssets ?? true,
              )
            : resolveGlobalAsset(repoRoot, src, globalRoots);

        if (resolved) {
          node.properties.src = resolved.url;
          pendingDimensionProbes.push({
            node,
            filePath: resolved.filePath,
            sourceRoot: resolved.sourceRoot,
          });
          // R3: the authored media entry's attribution follows its image.
          const credit = mediaCreditNode(src, media, lang);
          if (credit && parent && index !== undefined) {
            parent.children.splice(index + 1, 0, credit);
            return index + 2;
          }
          return;
        }
      }

      if (process.env.NODE_ENV !== "test") {
        console.warn(
          `[WARN] Missing image reference: '${src}' in directory '${sourceDir}'. Checked local-first/global fallback.`,
        );
      }

      const alt =
        typeof node.properties.alt === "string"
          ? node.properties.alt.trim()
          : "";
      node.tagName = "span";
      node.properties = {
        className: ["notebook-media-missing"],
        "data-recovery-state": "missing-media",
        ...(alt
          ? { role: "img", "aria-label": alt }
          : { role: "presentation", "aria-hidden": "true" }),
      };
      node.children = alt ? [{ type: "text", value: alt }] : [];
    });

    await Promise.all(
      pendingDimensionProbes.map(async ({ node, filePath, sourceRoot }) => {
        if (!node.properties) return;
        if (node.properties.width || node.properties.height) return;
        const dimensions = await probeImageDimensions(filePath, sourceRoot);
        if (dimensions) {
          node.properties.width = dimensions.width;
          node.properties.height = dimensions.height;
        }
      }),
    );
  };
}

function rehypeMermaidBlocks() {
  return (tree: Root) => {
    visit(tree, "element", (node: any) => {
      if (node.tagName === "pre" && node.children?.[0]?.tagName === "code") {
        const codeNode = node.children[0];
        const className = codeNode.properties?.className || [];
        if (className.includes("language-mermaid")) {
          node.tagName = "div";
          node.properties = { className: ["mermaid"] };
          node.children = codeNode.children;
        }
      }
    });
  };
}

function remarkObsidianCallouts() {
  return (tree: Node) => {
    visit(tree, "blockquote", (node: any) => {
      let targetTextNode: any = null;
      let targetParent: any = null;

      // Helper to find the first text node
      const findFirstTextNode = (currentNode: any, parent: any): boolean => {
        if (currentNode.type === "text") {
          targetTextNode = currentNode;
          targetParent = parent;
          return true;
        }
        if (currentNode.children) {
          for (const child of currentNode.children) {
            if (findFirstTextNode(child, currentNode)) return true;
          }
        }
        return false;
      };

      findFirstTextNode(node, null);

      if (!targetTextNode) return;

      const firstLine = targetTextNode.value || "";
      // Match [!TYPE] or [!TYPE] Title. Also handle optional leading space and case-insensitivity.
      // Obsidian callouts sometimes have unconventional line endings or leading spaces.
      const match = firstLine.match(/^\s*\[!([a-zA-Z]+)\]\s*(.*?)($|[\r\n])/i);

      if (match) {
        const type = match[1].toLowerCase();
        const titleText = match[2].trim();

        // Transform blockquote to a callout container
        const data = node.data || (node.data = {});
        data.hName = "div";
        data.hProperties = {
          className: ["callout", `callout-${type}`],
          "data-callout-type": type,
        };

        // Remove the [!TYPE] marker from text
        targetTextNode.value = firstLine.replace(match[0], "").trim();

        // If the text node is now empty, remove it from its parent
        if (!targetTextNode.value.trim() && targetParent) {
          targetParent.children = targetParent.children.filter(
            (c: any) => c !== targetTextNode,
          );
        }

        // Add callout title as the first child of the blockquote node
        node.children.unshift({
          type: "div",
          data: {
            hName: "div",
            hProperties: { className: ["callout-title"] },
          },
          children: [
            {
              type: "text",
              value: titleText || type.charAt(0).toUpperCase() + type.slice(1),
            },
          ],
        });
      }
    });
  };
}

function rehypeCodeCopyBlocks(language: "ko" | "en") {
  return (tree: Root) => {
    visit(
      tree,
      "element",
      (node: any, index: number | undefined, parent: any) => {
        // Find a pre block that contains code
        if (node.tagName === "pre" && parent !== null && index !== undefined) {
          // Skip if parent is already our wrapper to avoid infinite recursion
          if (
            parent.properties &&
            parent.properties.className &&
            parent.properties.className.includes("code-block-wrapper")
          ) {
            return;
          }

          // Extract language from the code tag or the pre root. Shiki's
          // rehype output uses the raw `class` property key (not hast's
          // `className`) and may hold a string, so normalize both shapes.
          const codeNode = node.children.find((c: any) => c.tagName === "code");
          const classList = (element: any): string[] => {
            const raw =
              element?.properties?.className ?? element?.properties?.class;
            if (Array.isArray(raw)) return raw.map(String);
            if (typeof raw === "string") return raw.split(/\s+/);
            return [];
          };
          const langMatch = [...classList(codeNode), ...classList(node)]
            .find((c) => c.startsWith("language-"))
            ?.replace("language-", "");
          const lang = langMatch ? langMatch.toUpperCase() : "CODE";

          // Extract filename from meta title attribute (set via parseMetaString)
          const filename =
            typeof node.properties?.title === "string"
              ? node.properties.title
              : null;

          const wrapper = {
            type: "element",
            tagName: "div",
            properties: {
              className: [
                "group",
                "relative",
                "code-block-wrapper",
                "min-w-0",
                "max-w-full",
                "my-8",
                "rounded-xl",
                "overflow-hidden",
                "border",
                "border-[rgb(var(--product-dark-border))]",
                "bg-[rgb(var(--product-dark))]",
                "text-[rgb(var(--product-dark-foreground))]",
                "shadow-none",
              ],
            },
            children: [
              // Language Label Header
              {
                type: "element",
                tagName: "div",
                properties: {
                  className: [
                    "flex",
                    "items-center",
                    "justify-between",
                    "min-w-0",
                    "px-4",
                    "pr-16",
                    "py-2",
                    "bg-[rgb(var(--product-dark-elevated))]",
                    "border-b",
                    "border-[rgb(var(--product-dark-border))]",
                    "text-[10px]",
                    "font-bold",
                    "tracking-normal",
                    "text-[rgb(var(--product-dark-muted))]",
                    "uppercase",
                  ],
                },
                children: [
                  ...(filename
                    ? [
                        {
                          type: "element",
                          tagName: "span",
                          properties: {
                            className: [
                              "code-filename",
                              "min-w-0",
                              "text-xs",
                              "font-mono",
                              "text-[rgb(var(--product-dark-muted))]",
                              "[overflow-wrap:anywhere]",
                            ],
                          },
                          children: [{ type: "text", value: filename }],
                        },
                      ]
                    : []),
                  { type: "text", value: lang },
                ],
              },
              node,
              {
                type: "element",
                tagName: "button",
                properties: {
                  className: [
                    "absolute",
                    "top-1.5",
                    "right-2",
                    "min-h-[44px]",
                    "min-w-[44px]",
                    "flex",
                    "items-center",
                    "justify-center",
                    "p-3",
                    "rounded-lg",
                    "bg-[rgb(var(--product-dark-elevated))]",
                    "border",
                    "border-[rgb(var(--product-dark-border))]",
                    "text-[rgb(var(--product-dark-muted))]",
                    "transition-colors",
                    "opacity-0",
                    "group-hover:opacity-100",
                    "focus-visible:opacity-100",
                    "focus-visible:ring-2",
                    "focus-visible:ring-primary/50",
                    "hover:bg-[rgb(var(--product-dark))]",
                    "hover:text-[rgb(var(--product-dark-foreground))]",
                    "copy-button",
                  ],
                  "aria-label":
                    language === "ko"
                      ? `${lang} 코드 복사`
                      : `Copy ${lang} code`,
                  "data-copy-button": "true",
                  ...(language === "ko" ? { "data-code-language": lang } : {}),
                },
                children: [
                  {
                    type: "element",
                    tagName: "svg",
                    properties: {
                      xmlns: "http://www.w3.org/2000/svg",
                      width: "14",
                      height: "14",
                      viewBox: "0 0 24 24",
                      fill: "none",
                      stroke: "currentColor",
                      strokeWidth: "2.5",
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                      className: "lucide lucide-copy",
                    },
                    children: [
                      {
                        type: "element",
                        tagName: "rect",
                        properties: {
                          width: "14",
                          height: "14",
                          x: "8",
                          y: "8",
                          rx: "2",
                          ry: "2",
                        },
                        children: [],
                      },
                      {
                        type: "element",
                        tagName: "path",
                        properties: {
                          d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
                        },
                        children: [],
                      },
                    ],
                  },
                ],
              },
            ],
          };

          parent.children[index] = wrapper;
        }
      },
    );
  };
}

export function extractTocFromHtml(
  html: string,
): Array<{ id: string; text: string; level: number }> {
  const decodeHtmlEntities = (value: string): string =>
    value
      .replace(/&#(\d+);/g, (_, code) =>
        String.fromCodePoint(Number.parseInt(code, 10)),
      )
      .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
        String.fromCodePoint(Number.parseInt(code, 16)),
      )
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");

  const results: Array<{ id: string; text: string; level: number }> = [];
  const regex = /<h([1-6])[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    results.push({
      level: Number(match[1]),
      id: match[2],
      text: decodeHtmlEntities(match[3].replace(/<[^>]+>/g, "").trim()),
    });
  }
  return results;
}

function rehypeTableWrappers({
  language = "ko",
}: {
  language?: "ko" | "en";
} = {}) {
  return (tree: Root) => {
    visit(
      tree,
      "element",
      (node: any, index: number | undefined, parent: any) => {
        if (
          node.tagName === "table" &&
          parent !== null &&
          index !== undefined
        ) {
          if (
            parent.properties &&
            parent.properties.className &&
            parent.properties.className.includes("table-wrapper")
          ) {
            return;
          }

          const wrapper = {
            type: "element",
            tagName: "div",
            properties: {
              className: [
                "overflow-x-auto",
                "max-w-full",
                "scrollbar-thin",
                "table-wrapper",
                "my-6",
                "rounded-lg",
                "focus-visible:outline-none",
                "focus-visible:ring-2",
                "focus-visible:ring-primary",
                "focus-visible:ring-offset-2",
                "focus-visible:ring-offset-background",
              ],
              tabIndex: 0,
              role: "region",
              ariaLabel:
                language === "ko" ? "스크롤 가능한 표" : "Scrollable table",
            },
            children: [node],
          };

          parent.children[index] = wrapper;
        }
      },
    );
  };
}

function rehypeTaskListLabels(language: "ko" | "en") {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (
        node.tagName !== "li" ||
        !Array.isArray(node.properties.className) ||
        !node.properties.className.includes("task-list-item")
      ) {
        return;
      }

      const checkbox = node.children.find(
        (child): child is Element =>
          child.type === "element" &&
          child.tagName === "input" &&
          child.properties.type === "checkbox",
      );
      if (!checkbox) return;

      const text: string[] = [];
      for (const child of node.children) {
        if (child.type === "element" && ["ul", "ol"].includes(child.tagName))
          continue;
        visit(child, "text", (textNode) => {
          text.push(textNode.value);
        });
      }
      checkbox.properties.ariaLabel =
        text.join(" ").replace(/\s+/g, " ").trim() ||
        (language === "en" ? "Checklist item" : "체크리스트 항목");
    });
  };
}

/**
 * Ensure external web links in markdown content have target="_blank" and rel="noopener noreferrer".
 */
function rehypeExternalLinks() {
  return (tree: Root) => {
    visit(tree, "element", (node: any) => {
      if (node.tagName !== "a") return;
      const href = String(node.properties?.href ?? "");
      if (/^(https?:|\/\/)/i.test(href)) {
        node.properties = node.properties || {};
        node.properties.target = "_blank";
        node.properties.rel = "noopener noreferrer";
      }
    });
  };
}

let cachedWikilinkIndex: ReturnType<typeof buildWikilinkIndex> | null = null;

function getWikilinkIndex() {
  cachedWikilinkIndex ??= buildWikilinkIndex(routeMapData, {
    defaultLang: loadSiteConfig().params.defaultLanguageCode,
    profile: editorialProfile(),
  });
  return cachedWikilinkIndex;
}

function wikilinkOptions(lang?: string) {
  return {
    lang: lang ?? loadSiteConfig().params.defaultLanguageCode,
  };
}

/** Wikilinks as their displayed text, for excerpts and other plain-text surfaces. */
export function wikilinkPlainText(
  markdown: string,
  lang?: string,
  selectedIndex?: ReturnType<typeof buildWikilinkIndex>,
): string {
  const options = wikilinkOptions(lang);
  return wikilinksToText(
    markdown,
    (inner: string) =>
      resolveWikilink(inner, selectedIndex ?? getWikilinkIndex(), options).text,
  );
}

/**
 * A wikilink in a text node becomes a link to a published
 * document or an http(s) target, or its display text. Code and authored literal nodes keep `[[…]]` as written; embeds are prepared
 * from AST text before this transform.
 */
function remarkWikilinks(
  lang?: string,
  selectedIndex?: ReturnType<typeof buildWikilinkIndex>,
) {
  const options = wikilinkOptions(lang);
  return (tree: Node) => {
    // GFM autolinks the URL or email of `[[https://…]]`, leaving a prefix such as
    // `mailto:` and trailing punctuation outside; join the link's literal text back
    // between its neighbours so the wikilink is one text node again.
    visit(tree, "link", (node: any, index, parent: any) => {
      if (!parent || index === undefined) return;
      const before = parent.children[index - 1];
      const after = parent.children[index + 1];
      const literal = node.children?.every(
        (child: any) => child.type === "text",
      )
        ? node.children.map((child: any) => child.value).join("")
        : "";
      if (
        !literal ||
        before?.type !== "text" ||
        !/\[\[[^[\]\n]*$/u.test(before.value) ||
        after?.type !== "text" ||
        !/^[^[\]\n]*\]\]/u.test(after.value)
      ) {
        return;
      }
      before.value += literal + after.value;
      parent.children.splice(index, 2);
      return index;
    });
    // Text anywhere inside a link keeps a resolved wikilink as text (no nested anchors).
    const insideLink = new Set<unknown>();
    visit(tree, (node: any) => {
      if (node.type !== "link" && node.type !== "linkReference") return;
      visit(node, "text", (text: unknown) => {
        insideLink.add(text);
      });
    });
    visit(tree, "text", (node: any, index, parent: any) => {
      if (
        !parent ||
        index === undefined ||
        node.data?.authoredLiteral ||
        !node.value.includes("[[")
      )
        return;
      const replacement: any[] = [];
      let last = 0;
      for (const match of String(node.value).matchAll(WIKILINK)) {
        const start = match.index ?? 0;
        if (start > last) {
          replacement.push({
            type: "text",
            value: node.value.slice(last, start),
          });
        }
        if (
          !selectedIndex &&
          !/^https?:\/\//i.test(match[1].split("|")[0].trim())
        )
          throw new Error(
            "Current link context required for internal wikilink",
          );
        const { href, text } = resolveWikilink(
          match[1],
          selectedIndex!,
          options,
        );
        replacement.push(
          href && !insideLink.has(node)
            ? {
                type: "link",
                url: href,
                data: { resolvedWikilink: true },
                children: [{ type: "text", value: text }],
              }
            : { type: "text", value: text },
        );
        last = start + match[0].length;
      }
      if (replacement.length === 0) return;
      if (last < node.value.length) {
        replacement.push({ type: "text", value: node.value.slice(last) });
      }
      parent.children.splice(index, 1, ...replacement);
      return index + replacement.length;
    });
  };
}

export interface AuthoredHastOptions {
  readonly basePath?: string;
  readonly sourceDir?: string;
  readonly lang?: string;
  readonly media?: readonly MediaEntry[];
  readonly source?: Pick<RouteNode, "lang" | "routePath" | "sourcePath">;
  readonly wikilinkIndex?: ReturnType<typeof buildWikilinkIndex>;
}

export async function prepareAuthoredHast(
  markdown: string,
  options: AuthoredHastOptions = {},
): Promise<Root> {
  const { basePath, sourceDir, lang, media, source, wikilinkIndex } = options;
  const authoredTree = prepareAuthoredMarkdownAst(markdown);
  guardAuthoredPublicValues(authoredTree);
  const imageOptimizationConfig = getImageOptimizationConfig();
  const processor = unified()
    .use(remarkObsidianCallouts)
    .use(remarkWikilinks, source?.lang ?? lang, wikilinkIndex)
    .use(remarkRehype, {
      allowDangerousHtml: false,
      handlers: {
        link(
          state: Parameters<typeof defaultHandlers.link>[0],
          node: Parameters<typeof defaultHandlers.link>[1],
        ): Element {
          const result = defaultHandlers.link(state, node);
          if (
            (node.data as { resolvedWikilink?: boolean } | undefined)
              ?.resolvedWikilink
          )
            result.data = {
              ...result.data,
              resolvedWikilink: true,
            } as Element["data"];
          return result;
        },
        authoredYoutube(_state: unknown, node: Node): Element {
          const video = node as AuthoredYoutube;
          return {
            type: "element",
            tagName: "div",
            properties: {
              className: [
                "aspect-video",
                "w-full",
                "rounded-lg",
                "overflow-hidden",
                "border",
                "border-border",
                "my-8",
              ],
            },
            children: [
              {
                type: "element",
                tagName: "iframe",
                properties: {
                  src: "https://www.youtube.com/embed/" + video.id,
                  title:
                    video.title ||
                    (lang === "en" || basePath?.startsWith("/en")
                      ? "YouTube video"
                      : "유튜브 동영상"),
                  className: ["w-full", "h-full"],
                  loading: "lazy",
                  allowFullScreen: true,
                },
                children: [],
              },
            ],
          };
        },
      },
    })
    .use(rehypeKatex)
    .use(
      rehypeTaskListLabels,
      lang === "en" || basePath === "/en" || basePath?.startsWith("/en/")
        ? "en"
        : "ko",
    )
    .use(rehypeTableWrappers, {
      language:
        lang === "en" || basePath === "/en" || basePath?.startsWith("/en/")
          ? "en"
          : "ko",
    })
    .use(rehypeMermaidBlocks)
    .use(rehypeImageResolution, sourceDir || basePath || "", { media, lang })
    .use(rehypeOptimizedImages, imageOptimizationConfig)
    .use(rehypeArchiveContent)
    .use(rehypeRejectRaw);
  return (await processor.run(authoredTree)) as Root;
}

function elementIds(tree: Root): string[] {
  const ids: string[] = [];
  visit(tree, "element", (node: Element) => {
    if (node.properties?.id !== undefined && node.properties.id !== null)
      ids.push(String(node.properties.id));
  });
  return ids;
}

export async function renderPreparedHast(
  tree: Root,
  options: {
    readonly context?: CurrentLinkContext;
    readonly lang?: LanguageCode;
  } = {},
): Promise<{ html: string; diagnostics: readonly CurrentLinkDiagnostic[] }> {
  if (options.context && options.lang !== "ko" && options.lang !== "en")
    throw new TypeError(
      "Supported display language required for current link context",
    );
  rehypeRejectRaw()(tree);
  let hasCode = false;
  const supportedLanguages = new Set<BundledLanguage>();
  visit(tree, "element", (node: Element) => {
    const code = node.tagName === "pre" ? node.children[0] : undefined;
    if (code?.type !== "element" || code.tagName !== "code") return;
    hasCode = true;
    const classes = code.properties?.className;
    if (!Array.isArray(classes)) return;
    const languageClass = classes.find(
      (value) => typeof value === "string" && value.startsWith("language-"),
    );
    if (typeof languageClass !== "string") return;
    const language = languageClass.slice(9);
    if (Object.hasOwn(bundledLanguages, language))
      supportedLanguages.add(language as BundledLanguage);
  });
  let presented = tree;
  if (hasCode) {
    const beforeIds = elementIds(tree);
    presented = (await unified()
      .use(rehypeShiki, {
        langs: [...supportedLanguages],
        themes: { light: "github-light", dark: "github-dark-dimmed" },
        defaultColor: false,
        addLanguageClass: true,
        parseMetaString(metaString) {
          const match = metaString.match(/title="([^"]+)"/);
          return match ? { title: match[1] } : {};
        },
      })
      .use(rehypeCodeCopyBlocks, options.lang === "ko" ? "ko" : "en")
      .run(structuredClone(tree))) as Root;
    const afterIds = elementIds(presented);
    if (
      beforeIds.length !== afterIds.length ||
      beforeIds.some((id, index) => id !== afterIds[index])
    )
      throw new Error("Code decoration changed presented anchor IDs");
  }
  const siteOrigins =
    options.context?.siteOrigins ??
    new Set([
      new URL(loadSiteConfig().baseURL).origin,
      new URL(loadSiteConfig({ env: "production" }).baseURL).origin,
    ]);
  const adapted = adaptCurrentLinks(
    presented,
    options.context,
    options.lang === "en" ? "en" : "ko",
    siteOrigins,
  );
  rehypeRejectRaw()(adapted.tree);
  rehypeExternalLinks()(adapted.tree);
  guardRenderedPublicTitles(adapted.tree);
  const html = unified()
    .use(rehypeStringify, { allowDangerousHtml: false })
    .stringify(adapted.tree)
    .toString();
  guardPrivateReferences(html, options.context?.canonicalRoutePath ?? "");
  return { html, diagnostics: adapted.diagnostics };
}

export async function markdownToHtml(
  markdown: string,
  basePath?: string,
  sourceDir?: string,
  lang?: string,
  media?: readonly MediaEntry[],
  options?: { readonly context?: CurrentLinkContext },
): Promise<string> {
  if (options?.context && lang !== "ko" && lang !== "en")
    throw new TypeError(
      "Supported display language required for current link context",
    );
  const context = options?.context;
  const wikilinkIndex = context
    ? buildWikilinkIndex(
        Object.fromEntries(
          [...context.index.files.values()].map((node) => [
            node.routePath,
            node,
          ]),
        ),
        {
          defaultLang: loadSiteConfig().params.defaultLanguageCode,
          profile: editorialProfile(),
        },
      )
    : undefined;
  const tree = await prepareAuthoredHast(markdown, {
    basePath,
    sourceDir,
    lang,
    media,
    source: context?.source,
    wikilinkIndex,
  });
  const projected = projectPresentedAnchors({
    parts: [{ tree }],
    generatedIds: [],
  });
  return (
    await renderPreparedHast(projected.parts[0], {
      context,
      lang: lang as LanguageCode | undefined,
    })
  ).html;
}

const VAULT_ROOT_PATH =
  /(?:00_System|10_Inbox|20_ZK|30_PARA|40_Journal|50_Calendar|60_Assets)\/[^\s<>"'`)]*/giu;

/**
 * A published page carries no Vault path: wikilinks render as links or text, so
 * only the rendered text, inline code included, is checked. Production fails; development, which renders drafts, only warns.
 */
function guardPrivateReferences(html: string, _where: string) {
  const found = html.replace(/<[^>]*>/gu, "").match(VAULT_ROOT_PATH) ?? [];
  if (found.length === 0) return;
  const roots = [
    ...new Set(found.map((reference) => reference.split("/")[0] + "/")),
  ];
  const message = `private Vault reference in rendered content (${roots.join(", ")})`;
  if (editorialProfile() === "production") throw new Error(message);
  console.warn(message);
}

/** Decode only an inspection copy, including repeated ASCII URI encodings. */
function authoredPrivateRoots(value: string): string[] {
  let inspected = value;
  for (let pass = 0; pass <= 8; pass++) {
    const found = inspected.replaceAll("\\", "/").match(VAULT_ROOT_PATH) ?? [];
    if (found.length)
      return [
        ...new Set(found.map((reference) => reference.split("/")[0] + "/")),
      ];
    const decoded = inspected.replace(
      /%([0-9a-f]{2})/giu,
      (_match, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)),
    );
    if (decoded === inspected) return [];
    if (pass === 8) throw new Error("Invalid authored value encoding");
    inspected = decoded;
  }
  return [];
}

function guardRenderedPublicTitles(tree: Root): void {
  const check = (value: string, field: string) => {
    const roots = authoredPrivateRoots(value);
    if (roots.length)
      throw new Error(
        `private Vault reference in ${field} (${roots.join(", ")})`,
      );
  };
  visit(tree, "element", (node: Element) => {
    if (typeof node.properties?.title === "string")
      check(node.properties.title, "rendered title");
    if (node.tagName !== "span") return;
    const classes = node.properties?.className;
    if (!Array.isArray(classes) || !classes.includes("code-filename")) return;
    for (const child of node.children)
      if (child.type === "text") check(child.value, "code filename");
  });
}

function guardAuthoredPublicValues(tree: Node) {
  const typedValues: string[] = [];
  visit(tree, (node: Node) => {
    if (node.type === "authoredYoutube") {
      const video = node as AuthoredYoutube;
      typedValues.push(video.id, video.title ?? "");
    } else if (node.type === "image") {
      const image = node as import("mdast").Image;
      if (image.data?.authoredMedia)
        typedValues.push(image.url, image.alt ?? "", image.title ?? "");
    } else if (node.type === "authoredCaption") {
      typedValues.push(
        ...(node as import("mdast").Parent).children.map(
          (child) => (child as import("mdast").Text).value,
        ),
      );
    }
  });
  // New typed public fields are never emitted with a private value, including
  // development. The pure prepared tree retains the original authored data.
  for (const value of typedValues) {
    const roots = authoredPrivateRoots(value);
    if (roots.length)
      throw new Error(
        "private Vault reference in authored media (" + roots.join(", ") + ")",
      );
  }
  visit(
    tree,
    "text",
    (node: { value: string; data?: { authoredLiteral?: boolean } }) => {
      if (!node.data?.authoredLiteral) return;
      const roots = authoredPrivateRoots(node.value);
      if (!roots.length) return;
      const message =
        "private Vault reference in authored text (" + roots.join(", ") + ")";
      if (editorialProfile() === "production") throw new Error(message);
      console.warn(message);
    },
  );
}

function rehypeRejectRaw() {
  return (tree: Root) => {
    visit(tree, "raw", () => {
      throw new Error("Unexpected raw HTML in rendered Markdown");
    });
  };
}
