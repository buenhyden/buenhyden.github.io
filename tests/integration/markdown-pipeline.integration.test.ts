import { describe, expect, it } from "vitest";
import { renderSanitizedMarkdown } from "@/lib/content-loader";

describe("Sanitized Bilingual Markdown Pipeline Integration (Shiki + rehype-sanitize + rehype-slug)", () => {
  it("strips script tags, event handlers, and javascript:/data: URLs while allowing https/mailto and dual-theme code blocks", async () => {
    const md = [
      "## Security Check",
      "",
      '<script>alert("xss")</script>',
      "",
      '<img src="x" onerror="alert(1)" />',
      "",
      "[bad js](javascript:alert(1))",
      "[bad data](data:text/html,<script>alert(1)</script>)",
      "[good link](https://example.com/docs)",
      "[good mail](mailto:hello@example.com)",
      "",
      "```ts",
      "export const safe = true;",
      "```",
    ].join("\n");

    const rendered = await renderSanitizedMarkdown(md, { locale: "en" });
    expect(rendered.html).not.toContain("<script");
    expect(rendered.html).not.toContain("onerror");
    expect(rendered.html).not.toContain("javascript:");
    expect(rendered.html).not.toContain("data:text/html");
    expect(rendered.html).toContain('href="https://example.com/docs"');
    expect(rendered.html).toContain('href="mailto:hello@example.com"');
    // The color rules match `pre.shiki span`, and the line rules `.line`.
    expect(rendered.html).toMatch(/<pre class="shiki [^>]*--shiki-light/);
    expect(rendered.html).toContain('<span class="line">');
    // The design system names the code block after this class.
    expect(rendered.html).toMatch(/<code class="[^"]*\blanguage-ts\b/);
    expect(rendered.headings[0]?.id).toBe("security-check");
  });

  it("keeps the page title as the only h1: drops a leading body h1 and demotes later ones", async () => {
    const rendered = await renderSanitizedMarkdown(
      "# Same As Title\n\nIntro\n\n# Later",
      { locale: "en" },
    );
    expect(rendered.html).not.toContain("<h1");
    expect(rendered.html).not.toContain("Same As Title");
    expect(rendered.html).toContain('<h2 id="later">Later</h2>');
  });

  it("finds the end of the first section, where a heading inside a quote is no section", async () => {
    const split = async (md: string) => {
      const { html, firstSectionEnd } = await renderSanitizedMarkdown(md);
      return [html.slice(0, firstSectionEnd), html.slice(firstSectionEnd)];
    };
    const [first, rest] = await split(
      "# Title\n\nIntro\n\n## One\n\n> ## Quoted\n\nText < &\n\n### Sub\n\n## Two\n\nEnd",
    );
    expect(first).toMatch(/Sub<\/h3>\s*$/);
    expect(rest).toMatch(/^<h2 id="two">Two<\/h2>/);
    expect((await split("Intro\n\n## One\n\nText"))[1]).toBe("");
    expect((await split("Text only"))[1]).toBe("");
  });
});
