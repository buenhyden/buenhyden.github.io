import { parseFragment } from "parse5";
import { markdownToHtml } from "@/lib/markdown";
import { describe, expect, it } from "vitest";

const SAMPLE = "### Python\n\n```python\nx = 1\n```\n";

// The full unified + Shiki pipeline cold-loads slowly under parallel suite
// runs; give these integration-ish checks room.
const TIMEOUT = 30_000;

type HtmlNode = { nodeName: string; childNodes?: HtmlNode[]; value?: string };
function codeText(html: string): string {
  const find = (node: HtmlNode): HtmlNode | undefined =>
    node.nodeName === "pre"
      ? node.childNodes?.find((child) => child.nodeName === "code")
      : node.childNodes?.map(find).find(Boolean);
  const text = (node: HtmlNode): string =>
    node.value ?? (node.childNodes ?? []).map(text).join("");
  const code = find(parseFragment(html) as HtmlNode);
  expect(code).toBeDefined();
  return text(code!);
}

describe("code window language labeling", () => {
  it(
    "renders localized copy names and preserves language identity before hydration",
    { timeout: TIMEOUT },
    async () => {
      const ko = await markdownToHtml(
        "```python\nx = 1\n```\n",
        "blog",
        undefined,
        "ko",
      );
      const en = await markdownToHtml(
        "```python\nx = 1\n```\n",
        "blog",
        undefined,
        "en",
      );
      expect(ko).toContain('aria-label="PYTHON 코드 복사"');
      expect(en).toContain('aria-label="Copy PYTHON code"');
      expect(ko).toContain('data-code-language="PYTHON"');
    },
  );
  for (const [language, source] of [
    ["ts", "const value: number = 42;"],
    ["js", "const value = 42;"],
  ] as const) {
    it(
      `highlights the ${language} alias and keeps its copyable source`,
      { timeout: TIMEOUT },
      async () => {
        const html = await markdownToHtml(
          `\`\`\`${language}\n${source}\n\`\`\`\n`,
          "blog",
        );
        expect(html).toContain("shiki");
        expect(html).toContain("code-block-wrapper");
        expect(html).toContain(
          `aria-label="Copy ${language.toUpperCase()} code"`,
        );
        expect(html).toContain('data-copy-button="true"');
        expect(codeText(html).trimEnd()).toBe(source);
      },
    );
  }

  it(
    "keeps an unknown fenced language literal and copyable",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "```definitely-not-a-shiki-language\nraw = value\n```\n",
        "blog",
      );
      expect(html).toContain("language-definitely-not-a-shiki-language");
      expect(html).toContain(
        'aria-label="Copy DEFINITELY-NOT-A-SHIKI-LANGUAGE code"',
      );
      expect(html).toContain('data-copy-button="true"');
      expect(html).not.toMatch(/<pre[^>]*class="[^"]*\bshiki\b/);
      expect(codeText(html).trimEnd()).toBe("raw = value");
    },
  );

  it(
    "keeps an unlabeled fence literal and copyable",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml("```\nraw = value\n```\n", "blog");
      expect(html).toContain("code-block-wrapper");
      expect(html).toContain('aria-label="Copy CODE code"');
      expect(html).toContain('data-copy-button="true"');
      expect(html).not.toMatch(/<pre[^>]*class="[^"]*\bshiki\b/);
      expect(codeText(html).trimEnd()).toBe("raw = value");
    },
  );

  it(
    "keeps explicit plaintext literal and copyable",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "```plaintext\nraw = value\n```\n",
        "blog",
      );
      expect(html).toContain("code-block-wrapper");
      expect(html).toContain('aria-label="Copy PLAINTEXT code"');
      expect(html).toContain('data-copy-button="true"');
      expect(codeText(html).trimEnd()).toBe("raw = value");
    },
  );

  it(
    "labels the title bar with the fence language",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml("```python\nx = 1\n```\n", "blog");
      expect(html).toContain("PYTHON");
      expect(html).not.toContain(">CODE<");
    },
  );

  it("keeps the heading on other sections", { timeout: TIMEOUT }, async () => {
    const html = await markdownToHtml(SAMPLE, "blog");
    expect(html).toContain("<h3");
  });
});
