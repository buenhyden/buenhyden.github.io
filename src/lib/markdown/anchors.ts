import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";
import { normalizePresentedText } from "../content/strip-duplicate-title";

type Part = {
  readonly tree: Root;
  readonly removeLeadingTitle?: {
    readonly title: string;
    readonly description?: string;
  };
};
const comparable = (value: string) =>
  value.replace(/\s+/g, " ").trim().toLowerCase();
const isElement = (
  node: Root["children"][number] | undefined,
  tag: string,
): node is Element => node?.type === "element" && node.tagName === tag;

function removeLead(tree: Root, title: string, description?: string): void {
  const first = tree.children.findIndex(
    (node) => node.type !== "text" || node.value.trim(),
  );
  if (first < 0 || !isElement(tree.children[first], "h1")) return;
  if (normalizePresentedText(tree.children[first]) !== comparable(title))
    return;
  tree.children.splice(0, first + 1);
  if (!description) return;
  const next = tree.children.findIndex(
    (node) => node.type !== "text" || node.value.trim(),
  );
  if (
    next >= 0 &&
    isElement(tree.children[next], "p") &&
    normalizePresentedText(tree.children[next]) === comparable(description)
  )
    tree.children.splice(0, next + 1);
}

export function projectPresentedAnchors(input: {
  readonly parts: readonly Part[];
  readonly generatedIds: readonly string[];
}): { parts: readonly Root[]; ids: ReadonlySet<string> } {
  const parts = input.parts.map((part) => structuredClone(part.tree));
  const used = new Set(input.generatedIds);
  for (const tree of parts)
    visit(tree, "element", (node) => {
      if (!/^h[1-6]$/.test(node.tagName)) return;
      if (node.properties?.id) {
        used.add(String(node.properties.id));
        return;
      }
      const raw = node.children
        .filter((child) => child.type === "text")
        .map((child) => child.value)
        .join(" ")
        .trim();
      let id = raw
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-+|-+$/g, "");
      if (!id) id = node.tagName;
      let finalId = id;
      let suffix = 1;
      while (used.has(finalId)) finalId = `${id}-${suffix++}`;
      node.properties.id = finalId;
      used.add(finalId);
    });
  input.parts.forEach((part, index) => {
    if (part.removeLeadingTitle)
      removeLead(
        parts[index],
        part.removeLeadingTitle.title,
        part.removeLeadingTitle.description,
      );
  });
  const ids = new Set(input.generatedIds);
  for (const tree of parts)
    visit(tree, "element", (node) => {
      if (node.properties?.id) ids.add(String(node.properties.id));
    });
  return { parts, ids };
}
