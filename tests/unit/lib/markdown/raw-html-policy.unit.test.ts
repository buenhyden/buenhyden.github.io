// @vitest-environment node
import { parseFragment, type DefaultTreeAdapterMap } from "parse5";
import { afterEach, describe, expect, it, vi } from "vitest";

import { resetEditorialProfileForTests } from "../../../../src/lib/content/editorial-selection";
import { markdownToHtml } from "../../../../src/lib/markdown";
import { markdownImageTargets } from "../../../../src/lib/markdown/image-references";
import { prepareAuthoredMarkdownAst } from "../../../../src/lib/markdown/authored-ast";

type HtmlNode = DefaultTreeAdapterMap["node"];
type HtmlElement = DefaultTreeAdapterMap["element"];

function textContent(node: HtmlNode): string {
  if ("value" in node) return node.value;
  if ("childNodes" in node) return node.childNodes.map(textContent).join("");
  return "";
}

function elements(node: HtmlNode): HtmlElement[] {
  if (!("childNodes" in node)) return [];
  return node.childNodes.flatMap((child) => [
    ...("tagName" in child ? [child] : []),
    ...elements(child),
  ]);
}

function attribute(node: HtmlElement, name: string): string | undefined {
  return node.attrs.find((item) => item.name === name)?.value;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  resetEditorialProfileForTests();
});

describe("authored HTML is visible, inert Markdown text", () => {
  it.each(["role", "benefit", "include", "extend"])(
    "preserves the <%s> pseudo-tag as text",
    async (tag) => {
      const html = await markdownToHtml(`<${tag}>Reader-facing value</${tag}>`);
      const tree = parseFragment(html);

      expect(textContent(tree)).toContain(
        `<${tag}>Reader-facing value</${tag}>`,
      );
      expect(elements(tree).some((node) => node.tagName === tag)).toBe(false);
    },
  );

  it.each([
    '<a href="https://example.test/out">outbound</a>',
    '<img src="/images/avatar/editorial-avatar.png" onerror="alert(1)">',
    '<figure><img src="/images/avatar/editorial-avatar.png"><figcaption>Caption</figcaption></figure>',
    '<picture><source srcset="/images/avatar/editorial-avatar.png"><img src="/images/avatar/editorial-avatar.png"></picture>',
    '<iframe src="https://example.test/embed"></iframe>',
    "<script>alert(1)</script>",
  ])("keeps authored markup inert: %s", async (source) => {
    const html = await markdownToHtml(source);
    const tree = parseFragment(html);

    expect(textContent(tree)).toContain(source);
    expect(
      elements(tree).filter((node) =>
        [
          "a",
          "img",
          "figure",
          "picture",
          "source",
          "iframe",
          "script",
        ].includes(node.tagName),
      ),
    ).toEqual([]);
  });

  it("rejects a private locator in authored HTML without exposing its filename", async () => {
    vi.stubEnv("BLOG_ENV", "production");
    resetEditorialProfileForTests();

    let error: unknown;
    try {
      await markdownToHtml(
        '<a href="20_ZK/private-secret-marker.md">notes</a>',
      );
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(/private.*reference/i);
    expect((error as Error).message).not.toContain("private-secret-marker");
  });
});

describe("typed media keeps authored values as data", () => {
  it("renders a contained figure image once and keeps caption markup literal", async () => {
    const html = await markdownToHtml(
      "{{< figure src='avatar/editorial-avatar.png' alt='Map <b>overview</b>' title='Reader & writer' caption='A <b>bold</b> guide' >}}",
    );
    const tree = parseFragment(html);
    const figure = elements(tree).find((node) => node.tagName === "figure");

    expect(figure).toBeDefined();
    const figureElements = elements(figure!);
    const images = figureElements.filter((node) => node.tagName === "img");
    const caption = figureElements.find(
      (node) => node.tagName === "figcaption",
    );
    expect(images).toHaveLength(1);
    expect(attribute(images[0], "src")).toBe(
      "/images/avatar/editorial-avatar.png",
    );
    expect(attribute(images[0], "alt")).toBe("Map <b>overview</b>");
    expect(attribute(images[0], "title")).toBe("Reader & writer");
    expect(caption && textContent(caption)).toBe("A <b>bold</b> guide");
    expect(figureElements.some((node) => node.tagName === "b")).toBe(false);
  });

  it("leaves embeds inside fenced and inline code and authored HTML as literal syntax", async () => {
    const html = await markdownToHtml(
      [
        "```md",
        "![[fenced-embed.png]]",
        "```",
        "`![[inline-embed.png]]`",
        "",
        "<div>![[html-embed.png]]</div>",
      ].join("\n"),
    );
    const tree = parseFragment(html);
    const code = elements(tree)
      .filter((node) => node.tagName === "code")
      .map(textContent);

    expect(code).toContain("![[fenced-embed.png]]");
    expect(code).toContain("![[inline-embed.png]]");
    expect(textContent(tree)).toContain("<div>![[html-embed.png]]</div>");
    expect(elements(tree).some((node) => node.tagName === "img")).toBe(false);
  });

  it("uses only the fixed YouTube origin for a valid video ID", async () => {
    const html = await markdownToHtml(
      '{{< youtube id="dQw4w9WgXcQ" title="Reader guide" >}}',
    );

    expect(html).toContain('src="https://www.youtube.com/embed/dQw4w9WgXcQ"');
    expect(html.match(/<iframe\b/g)).toHaveLength(1);
    expect(html).toContain('title="Reader guide"');
  });

  it.each([
    '{{< youtube id="invalid" >}}',
    "{{< youtube >}}",
    "{{< figure >}}",
    '{{< figure src="./a.png" src="./b.png" >}}',
    '{{< youtube dQw4w9WgXcQ id="dQw4w9WgXcQ" >}}',
    '{{< figure src="./a.png" mystery="value" >}}',
    '{{< figure src="./a.png" caption="unclosed >}}',
    '{{< figure src="../outside.png" >}}',
    '{{< figure src="%2e%2e/outside.png" >}}',
    '{{< figure src="./a.png" style="display:none" >}}',
    '{{< youtube id="dQw4w9WgXcQ" class="reader" >}}',
    '{{< youtube id="dQw4w9WgXcQ" onload="alert(1)" >}}',
    '{{< figure src="avatar/editorial-avatar.png" srcset="/outside.png" >}}',
    '{{< figure src="javascript:alert(1)" >}}',
  ])(
    "rejects invalid or untrusted typed media arguments: %s",
    async (source) => {
      await expect(markdownToHtml(source)).rejects.toThrow();
    },
  );
});

describe("prepared syntax provenance", () => {
  it("does not activate inline HTML contents and preserves quoted data", async () => {
    const source =
      "before <span>{{< youtube invalid >}} ![[hidden.png]]</span> after";
    const html = await markdownToHtml(source);
    expect(textContent(parseFragment(html))).toContain(source);
    expect(
      elements(parseFragment(html)).some((node) =>
        ["iframe", "img", "span"].includes(node.tagName),
      ),
    ).toBe(false);
    const figure = await markdownToHtml(
      `{{< figure 'avatar/editorial-avatar.png' alt='A "quoted" <img src="hidden.png">' caption='A "quote" >}} & <b>text</b>' >}}`,
    );
    const image = elements(parseFragment(figure)).find(
      (node) => node.tagName === "img",
    )!;
    expect(attribute(image, "alt")).toBe('A "quoted" <img src="hidden.png">');
    expect(
      elements(parseFragment(figure)).filter((node) => node.tagName === "img"),
    ).toHaveLength(1);
    expect(textContent(parseFragment(figure))).toContain(
      'A "quote" >}} & <b>text</b>',
    );
  });

  it("keeps trusted code, math and callouts usable beside authored HTML", async () => {
    const html = await markdownToHtml(
      "> [!note] Reader\n> Safe text\n\n<role>value</role>\n\n\x60\x60\x60js\nconst x = 1;\n\x60\x60\x60\n\n$x^2$",
    );
    expect(html).toContain('class="callout callout-note"');
    expect(html).toContain("shiki");
    expect(html).toContain("katex");
    expect(textContent(parseFragment(html))).toContain("<role>value</role>");
  });

  it("localizes default video titles and emits fixed safe attributes", async () => {
    const ko = await markdownToHtml("{{< youtube dQw4w9WgXcQ >}}");
    const en = await markdownToHtml(
      "{{< youtube dQw4w9WgXcQ >}}",
      "/en/posts/example/",
    );
    expect(ko).toContain('title="유튜브 동영상"');
    expect(en).toContain('title="YouTube video"');
    const iframe = elements(parseFragment(en)).find(
      (node) => node.tagName === "iframe",
    )!;
    expect(iframe.attrs.map((attr) => attr.name).sort()).toEqual([
      "allowfullscreen",
      "class",
      "loading",
      "src",
      "title",
    ]);
  });
});

describe("typed media edge boundaries", () => {
  it.each(["![[javascript:alert(1)]]", "![[/outside.png]]", "![[]]"])(
    "rejects an unsafe or missing Obsidian source %s",
    async (source) => {
      await expect(markdownToHtml(source)).rejects.toThrow(
        /Invalid authored media/,
      );
    },
  );

  it("preserves spaces and entity text around embeds", async () => {
    const source = "A &amp; B {{< youtube dQw4w9WgXcQ >}} after";
    const tree = parseFragment(await markdownToHtml(source));
    expect(
      elements(tree)
        .filter((node) => node.tagName === "p")
        .map(textContent),
    ).toEqual(["A & B ", " after"]);
  });
});

it("keeps an inline HTML region inert across paragraphs and resumes after its close", async () => {
  const source =
    "before <span>\n\n{{< youtube invalid >}} ![[hidden.png]]\n\nend </span> after {{< youtube dQw4w9WgXcQ >}}";
  const html = await markdownToHtml(source);
  const tree = parseFragment(html);
  expect(textContent(tree)).toContain(
    "{{< youtube invalid >}} ![[hidden.png]]",
  );
  expect(
    elements(tree).filter((node) => node.tagName === "iframe"),
  ).toHaveLength(1);
  expect(elements(tree).some((node) => node.tagName === "img")).toBe(false);
});

describe("review repair boundaries", () => {
  it("keeps later Markdown after an unmatched pseudo-tag", async () => {
    const source =
      "Intro <role>\n\n## Later heading\n\n- actual item\n\n| Cell |\n| --- |\n| Actual |\n\n![safe](avatar/editorial-avatar.png)";
    const html = await markdownToHtml(source);
    const nodes = elements(parseFragment(html));
    expect(textContent(parseFragment(html))).toContain("<role>");
    expect(
      nodes.find((node) => node.tagName === "h2") &&
        textContent(nodes.find((node) => node.tagName === "h2")!),
    ).toBe("Later heading");
    expect(nodes.some((node) => node.tagName === "ul")).toBe(true);
    expect(nodes.some((node) => node.tagName === "table")).toBe(true);
    expect(nodes.some((node) => node.tagName === "img")).toBe(true);
    expect(markdownImageTargets(source, { enabled: false })).toEqual([
      "avatar/editorial-avatar.png",
    ]);
  });

  it.each([
    'before <span title="x> </span>">',
    "before <span><!-- </span> -->",
    "before <span> \x60</span>\x60",
    "before <span> $\\text{</span>}$",
  ])(
    "does not let a literal close token end an authored HTML region: %s",
    async (opening) => {
      const source =
        opening +
        " ![[hidden.png]] {{< youtube dQw4w9WgXcQ >}} </span> after\n\n## Real heading";
      const html = await markdownToHtml(source);
      const nodes = elements(parseFragment(html));
      expect(textContent(parseFragment(html))).toContain(
        "![[hidden.png]] {{< youtube dQw4w9WgXcQ >}}",
      );
      expect(
        nodes.some((node) => ["img", "iframe"].includes(node.tagName)),
      ).toBe(false);
      expect(
        nodes.find((node) => node.tagName === "h2") &&
          textContent(nodes.find((node) => node.tagName === "h2")!),
      ).toBe("Real heading");
      expect(markdownImageTargets(source, { enabled: false })).toEqual([]);
    },
  );

  it.each(["production", "development"])(
    "guards all typed private fields before rendering or asset warnings in %s",
    async (profile) => {
      vi.stubEnv("BLOG_ENV", profile);
      vi.stubEnv("NODE_ENV", "development");
      resetEditorialProfileForTests();
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const privateValue = "20_ZK/private-synthetic-marker.md";
      const sources = [
        '{{< youtube dQw4w9WgXcQ title="' + privateValue + '" >}}',
        '{{< figure src="avatar/editorial-avatar.png" alt="' +
          privateValue +
          '" >}}',
        '{{< figure src="avatar/editorial-avatar.png" title="' +
          privateValue +
          '" >}}',
        '{{< figure src="avatar/editorial-avatar.png" caption="' +
          privateValue +
          '" >}}',
        '{{< figure src="20_ZK/private-synthetic-marker.png" >}}',
        "![[avatar/editorial-avatar.png|" + privateValue + "]]",
        "![[20_ZK/private-synthetic-marker.png]]",
      ];
      for (const source of sources) {
        expect(JSON.stringify(prepareAuthoredMarkdownAst(source))).toContain(
          "private-synthetic-marker",
        );
        let failure: unknown;
        try {
          await markdownToHtml(source, undefined, "/private-source-directory");
        } catch (error) {
          failure = error;
        }
        expect(failure).toBeInstanceOf(Error);
        expect((failure as Error).message).toMatch(/private.*reference/i);
        expect((failure as Error).message).not.toContain(
          "private-synthetic-marker",
        );
        expect((failure as Error).message).not.toContain(
          "private-source-directory",
        );
      }
      expect(warn.mock.calls.flat().join(" ")).not.toContain(
        "private-synthetic-marker",
      );
      warn.mockRestore();
    },
  );

  it.each([
    "20_ZK%2Fprivate-synthetic-marker.md",
    "%32%30%5f%5a%4b%2fprivate-synthetic-marker.md",
    "20_ZK%252Fprivate-synthetic-marker.md",
    "%2532%2530%255f%255a%254b%252fprivate-synthetic-marker.md",
    "20_ZK%2Fprivate-synthetic-marker%ZZ.md",
    "20_ZK%5Cprivate-synthetic-marker.md",
  ])(
    "inspects encoded private literals without exposing their value: %s",
    async (target) => {
      vi.stubEnv("BLOG_ENV", "production");
      resetEditorialProfileForTests();
      let failure: unknown;
      try {
        await markdownToHtml('<a href="' + target + '">notes</a>');
      } catch (error) {
        failure = error;
      }
      expect(failure).toBeInstanceOf(Error);
      expect((failure as Error).message).toMatch(/private.*reference/i);
      expect((failure as Error).message).not.toContain(
        "private-synthetic-marker",
      );
    },
  );

  it("preserves safe malformed percent text and fails closed on excessive encoding", async () => {
    vi.stubEnv("BLOG_ENV", "production");
    resetEditorialProfileForTests();
    const source = '<a href="safe%ZZ%2Fpath">100% ordinary</a>';
    expect(textContent(parseFragment(await markdownToHtml(source)))).toContain(
      source,
    );
    let encoded = "20_ZK/private-synthetic-marker.md";
    for (let index = 0; index < 12; index++)
      encoded = encodeURIComponent(encoded);
    await expect(
      markdownToHtml('<a href="' + encoded + '">notes</a>'),
    ).rejects.toThrow(/encoding|private.*reference/i);
  });

  it.each([
    '{{< figure src="avatar/editorial-avatar.png" caption="Caption" >}}',
    "{{< youtube dQw4w9WgXcQ >}}",
    'Before {{< figure src="avatar/editorial-avatar.png" >}} middle {{< youtube dQw4w9WgXcQ >}} after',
    "*Before {{< youtube dQw4w9WgXcQ >}} after*",
  ])(
    "places typed blocks outside paragraphs without browser repair: %s",
    async (source) => {
      const html = await markdownToHtml(source);
      const tree = parseFragment(html);
      const nodes = elements(tree);
      expect(html).not.toMatch(/<p>\s*<(?:figure|div)\b/u);
      expect(
        nodes
          .filter((node) => node.tagName === "p")
          .every((node) => textContent(node).trim().length > 0),
      ).toBe(true);
      expect(
        nodes
          .filter((node) => node.tagName === "p")
          .every(
            (node) =>
              !elements(node).some((child) =>
                ["figure", "div", "iframe"].includes(child.tagName),
              ),
          ),
      ).toBe(true);
      if (source.startsWith("Before"))
        expect(
          tree.childNodes
            .filter((node) => "tagName" in node)
            .map((node) => (node as HtmlElement).tagName),
        ).toEqual(["p", "figure", "p", "div", "p"]);
      if (source.startsWith("*Before"))
        expect(
          nodes.filter((node) => node.tagName === "em").map(textContent),
        ).toEqual(["Before ", " after"]);
    },
  );
});

it.each(["<?pi > </span> ?>", '<?xml version="1.0" > </span> ?>'])(
  "keeps processing-instruction content opaque inside authored HTML: %s",
  async (instruction) => {
    const hidden =
      "![[avatar/editorial-avatar.png]] {{< youtube dQw4w9WgXcQ >}}";
    const source =
      "before <span>" +
      instruction +
      " " +
      hidden +
      " </span> after\n\n## Following heading";
    const html = await markdownToHtml(source);
    const tree = parseFragment(html);
    const nodes = elements(tree);
    expect(textContent(tree)).toContain(hidden);
    expect(nodes.some((node) => ["img", "iframe"].includes(node.tagName))).toBe(
      false,
    );
    expect(
      nodes.find((node) => node.tagName === "h2") &&
        textContent(nodes.find((node) => node.tagName === "h2")!),
    ).toBe("Following heading");
    expect(markdownImageTargets(source, { enabled: false })).toEqual([]);
  },
);
