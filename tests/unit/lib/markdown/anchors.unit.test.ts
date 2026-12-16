import { projectPresentedAnchors } from "@/lib/markdown/anchors";
import type { Element, ElementContent, Root } from "hast";
import { describe, expect, it } from "vitest";

declare module "hast" {
  interface ElementData {
    resolvedWikilink?: boolean;
  }
}
function root(...children: Root["children"]): Root {
  return { type: "root", children };
}
function heading(tagName: "h1" | "h2", ...children: ElementContent[]): Element {
  return { type: "element" as const, tagName, properties: {}, children };
}
function text(value: string) {
  return { type: "text" as const, value };
}
function idsIn(tree: Root): string[] {
  return tree.children
    .filter(
      (child): child is Element =>
        child.type === "element" && /^h[1-6]$/.test(child.tagName),
    )
    .map((child) => String(child.properties.id));
}

describe("projectPresentedAnchors", () => {
  it("reserves generated IDs before authored headings and assigns unique IDs across parts", () => {
    const first = root(
      heading("h2", text("Projects")),
      heading("h2", text("Again")),
    );
    const second = root(
      heading("h2", text("Projects")),
      heading("h2", text("Projects")),
    );
    const before = JSON.stringify([first, second]);
    const result = projectPresentedAnchors({
      parts: [{ tree: first }, { tree: second }],
      generatedIds: ["projects"],
    });
    expect(idsIn(result.parts[0])).toEqual(["projects-1", "again"]);
    expect(idsIn(result.parts[1])).toEqual(["projects-2", "projects-3"]);
    expect([...result.ids]).toEqual(
      expect.arrayContaining([
        "projects",
        "projects-1",
        "again",
        "projects-2",
        "projects-3",
      ]),
    );
    expect(JSON.stringify([first, second])).toBe(before);
    expect(result.parts[0]).not.toBe(first);
  });

  it("uses only direct heading text and falls back for Korean or nested-only content", () => {
    const tree = root(
      heading("h2", text("First "), {
        type: "element",
        tagName: "em",
        properties: {},
        children: [text("Hidden")],
      }),
      heading("h2", text("한글")),
      heading("h2", {
        type: "element",
        tagName: "em",
        properties: {},
        children: [text("Nested")],
      }),
      heading("h2", text("한글")),
    );
    const result = projectPresentedAnchors({
      parts: [{ tree }],
      generatedIds: [],
    });
    expect(idsIn(result.parts[0])).toEqual(["first", "h2", "h2-1", "h2-2"]);
  });

  it("allocates before removing only a matching leading title and deck", () => {
    const before = root(
      heading("h1", text("Article")),
      {
        type: "element",
        tagName: "p",
        properties: {},
        children: [text("Lead & context")],
      },
      heading("h2", text("Article")),
    );
    const after = root(heading("h2", text("Article")));
    const result = projectPresentedAnchors({
      parts: [
        {
          tree: before,
          removeLeadingTitle: {
            title: "Article",
            description: "Lead & context",
          },
        },
        { tree: after },
      ],
      generatedIds: [],
    });
    expect(idsIn(result.parts[0])).toEqual(["article-1"]);
    expect(idsIn(result.parts[1])).toEqual(["article-2"]);
    expect(result.ids.has("article")).toBe(false);
    expect([...result.ids]).toEqual(["article-1", "article-2"]);
    expect(before.children).toHaveLength(3);
  });

  it("preserves cloned private link data while projecting IDs", () => {
    const link = {
      type: "element" as const,
      tagName: "a",
      properties: { href: "/posts/entries/target/" },
      data: { resolvedWikilink: true },
      children: [text("Target")],
    };
    const tree = root(heading("h2", text("Links")), link);
    const result = projectPresentedAnchors({
      parts: [{ tree }],
      generatedIds: [],
    });
    expect(result.parts[0].children[1]).toMatchObject({
      data: {
        resolvedWikilink: true,
      },
    });
    expect(result.parts[0].children[1]).not.toBe(link);
    expect(link.data.resolvedWikilink).toBe(true);
  });
});
