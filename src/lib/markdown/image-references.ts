import type { Element, Root } from "hast";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { assertAuthoredImageSource } from "../../../scripts/lib/content/authored-image-policy.mjs";
import type { ImageOptimizationConfig } from "../config/site-config.ts";
import { prepareAuthoredMarkdownAst } from "./authored-ast.ts";

/** Collect images from the same prepared grammar the renderer consumes. */
export function markdownImageTargets(
  markdown: string,
  _imageOptimizationConfig: ImageOptimizationConfig,
): string[] {
  const tree = unified()
    .use(remarkRehype, { allowDangerousHtml: false })
    .runSync(prepareAuthoredMarkdownAst(markdown)) as Root;
  const targets: string[] = [];
  visit(tree, "element", (node: Element) => {
    if (node.tagName === "img" && typeof node.properties?.src === "string") {
      targets.push(assertAuthoredImageSource(node.properties.src));
    }
  });
  return targets;
}

/** Images and explicit attachment links use the renderer's prepared grammar. */
export function markdownAssetTargets(
  markdown: string,
  _imageOptimizationConfig: ImageOptimizationConfig,
): { target: string; kind: "image" | "link" }[] {
  const tree = unified()
    .use(remarkRehype, { allowDangerousHtml: false })
    .runSync(prepareAuthoredMarkdownAst(markdown)) as Root;
  const targets: { target: string; kind: "image" | "link" }[] = [];
  visit(tree, "element", (node: Element) => {
    if (node.tagName === "img" && typeof node.properties?.src === "string") {
      targets.push({
        target: assertAuthoredImageSource(node.properties.src),
        kind: "image",
      });
    }
    if (node.tagName === "a" && typeof node.properties?.href === "string") {
      targets.push({ target: node.properties.href, kind: "link" });
    }
  });
  return targets;
}
