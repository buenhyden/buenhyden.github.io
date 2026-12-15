import { parseFragment } from "parse5";
import type { Root } from "hast";
import {
  prepareAuthoredHast,
  renderPreparedHast,
} from "../../../../src/lib/markdown";
import { projectPresentedAnchors } from "../../../../src/lib/markdown/anchors";
import { describe, expect, it } from "vitest";
import {
  markdownToHtml,
  extractTocFromHtml,
} from "../../../../src/lib/markdown";

type HtmlNode = { nodeName: string; childNodes?: HtmlNode[]; value?: string };
const findCode = (node: HtmlNode): HtmlNode | undefined =>
  node.nodeName === "pre"
    ? node.childNodes?.find((child) => child.nodeName === "code")
    : node.childNodes?.map(findCode).find(Boolean);
const htmlText = (node: HtmlNode): string =>
  node.value ?? (node.childNodes ?? []).map(htmlText).join("");

describe("markdown.ts processing", () => {
  describe("Shortcode processing", () => {
    it("converts Youtube shortcode to iframe", async () => {
      const markdown = '{{< youtube id="dQw4w9WgXcQ" title="Rick Roll" >}}';
      const html = await markdownToHtml(markdown);
      expect(html).toContain(
        '<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"',
      );
      expect(html).toContain('title="Rick Roll"');
    }, 20000);

    it("converts Figure shortcode to figure element with picture", async () => {
      const markdown =
        '{{< figure src="avatar/editorial-avatar.png" caption="Test Caption" >}}';
      const html = await markdownToHtml(markdown);
      expect(html).toContain("<figure");
      expect(html.match(/<picture\b/g)).toHaveLength(1);
      expect(html).toContain('src="/images/avatar/editorial-avatar.png"');
      expect(html).toContain("<figcaption");
      expect(html).toContain("Test Caption");
    });

    it("requires a selected index before rendering authored wikilinks", async () => {
      const markdown = "Check [[My Post|Custom Text]]";
      await expect(markdownToHtml(markdown)).rejects.toThrow(/index|context/i);
    });

    it("turns a missing ![[embedded-image]] into a semantic fallback", async () => {
      const markdown = "![[image.jpg|Alt Text]]";
      const html = await markdownToHtml(markdown);
      expect(html).not.toContain("<img");
      expect(html).toContain('data-recovery-state="missing-media"');
      expect(html).toContain('role="img"');
      expect(html).toContain('aria-label="Alt Text"');
    });
  });

  describe("Obsidian Callouts", () => {
    it("converts [!INFO] callout to div", async () => {
      const markdown = "> [!INFO] Title\n> This is info.";
      const html = await markdownToHtml(markdown);
      expect(html).toContain(
        '<div class="callout callout-info" data-callout-type="info">',
      );
      expect(html).toContain('<div class="callout-title">Title</div>');
    });
  });

  it("defers highlighted code and copy controls until selected rendering", async () => {
    const prepared = await prepareAuthoredHast(
      "## Alpha `code` $x$\n\n```ts\nconst answer = 42;\n```",
    );
    const preparedShape = JSON.stringify(prepared);
    expect(preparedShape).toContain("katex");
    expect(preparedShape).toContain("const answer = 42");
    expect(preparedShape).not.toContain("code-block-wrapper");
    expect(preparedShape).not.toContain("data-copy-button");
    expect(preparedShape).not.toContain("shiki");

    const projected = projectPresentedAnchors({
      parts: [{ tree: prepared }],
      generatedIds: [],
    });
    expect([...projected.ids]).toEqual(["alpha"]);
    const rendered = await renderPreparedHast(projected.parts[0]);
    expect(rendered.html).toContain('id="alpha"');
    expect(rendered.html).toContain("katex");
    expect(rendered.html).toContain("shiki");
    expect(rendered.html).toContain("code-block-wrapper");
    expect(rendered.html).toContain('data-copy-button="true"');
    const code = findCode(parseFragment(rendered.html) as HtmlNode);
    expect(code).toBeDefined();
    expect(htmlText(code!)).toContain("const answer = 42;");
  });

  it("keeps duplicate inline math and code heading IDs through selected rendering", async () => {
    const prepared = await prepareAuthoredHast(
      "## Alpha `code` $x$\n\n## Alpha `code` $x$",
    );
    const projected = projectPresentedAnchors({
      parts: [{ tree: prepared }],
      generatedIds: [],
    });
    expect([...projected.ids]).toEqual(["alpha", "alpha-1"]);
    const rendered = await renderPreparedHast(projected.parts[0]);
    expect(
      [...rendered.html.matchAll(/<h2 id="([^"]+)"/g)].map((match) => match[1]),
    ).toEqual([...projected.ids]);
    expect(rendered.html).toContain("katex");
  });

  it("rejects selected highlighting that changes an authored anchor ID", async () => {
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "pre",
          properties: { id: "stable-code-id" },
          children: [
            {
              type: "element",
              tagName: "code",
              properties: { className: ["language-ts"] },
              children: [{ type: "text", value: "const answer = 42;\n" }],
            },
          ],
        },
      ],
    };
    await expect(renderPreparedHast(tree)).rejects.toThrow(
      /id|anchor|highlight/i,
    );
  });

  describe("Rehype Plugins", () => {
    it("generates heading IDs correctly", async () => {
      const markdown = "# Hello World\n## Second Heading";
      const html = await markdownToHtml(markdown);
      expect(html).toContain('<h1 id="hello-world">');
      expect(html).toContain('<h2 id="second-heading">');
    });

    it("handles heading ID collisions", async () => {
      const markdown = "# Duplicate\n# Duplicate";
      const html = await markdownToHtml(markdown);
      expect(html).toContain('<h1 id="duplicate">');
      expect(html).toContain('<h1 id="duplicate-1">');
    });

    it("converts mermaid code blocks to mermaid divs", async () => {
      const markdown = "```mermaid\ngraph TD;\nA-->B;\n```";
      const html = await markdownToHtml(markdown);
      // Check for partial content to ignore newline differences
      expect(html).toContain('<div class="mermaid">graph TD;');
      expect(html).toContain("A-->B;");
      expect(html).toContain("</div>");
    });

    it("wraps tables in localized, keyboard-scrollable regions", async () => {
      const markdown = "| a | b |\n|---|---|\n| 1 | 2 |";
      const koHtml = await markdownToHtml(markdown, "/posts/example/");
      const enHtml = await markdownToHtml(markdown, "/en/posts/example/");

      expect(koHtml).toContain(
        'class="overflow-x-auto max-w-full scrollbar-thin table-wrapper my-6 rounded-lg',
      );
      expect(koHtml).toContain('tabindex="0"');
      expect(koHtml).toContain('role="region"');
      expect(koHtml).toContain('aria-label="스크롤 가능한 표"');
      expect(koHtml).toContain("<table");
      expect(enHtml).toContain('aria-label="Scrollable table"');
    });

    it("names read-only task checkboxes from their own visible text", async () => {
      const html = await markdownToHtml(
        "- [ ] Review **nested** text\n- [x] Reviewed item\n  - [ ] Child item\n",
        "/en/posts/example/",
      );

      expect(html).toMatch(/<input[^>]*aria-label="Review nested text"[^>]*>/);
      expect(html).toMatch(/<input[^>]*aria-label="Reviewed item"[^>]*>/);
      expect(html).toMatch(/<input[^>]*aria-label="Child item"[^>]*>/);
      expect(html).not.toContain('aria-label="Review nested text Child item"');
    });

    it("names a Korean task checkbox from its visible text", async () => {
      const html = await markdownToHtml("- [ ] 검토 항목\n", "/posts/example/");

      expect(html).toMatch(/<input[^>]*aria-label="검토 항목"[^>]*>/);
    });
  });

  describe("extractTocFromHtml", () => {
    it("extracts TOC items with level, id, and text", () => {
      const html = '<h1 id="h1">Title 1</h1><h2 id="h2">Title 2</h2>';
      const toc = extractTocFromHtml(html);
      expect(toc).toHaveLength(2);
      expect(toc[0]).toEqual({ level: 1, id: "h1", text: "Title 1" });
      expect(toc[1]).toEqual({ level: 2, id: "h2", text: "Title 2" });
    });

    it("decodes HTML entities in TOC text", () => {
      const html = '<h1 id="h1">A &amp; B</h1>';
      const toc = extractTocFromHtml(html);
      expect(toc[0].text).toBe("A & B");
    });
  });
});
