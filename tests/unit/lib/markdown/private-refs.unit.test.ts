import { buildCurrentSourceIndex } from "@/lib/content/current-source-index";
import {
  isSelected,
  resetEditorialProfileForTests,
} from "@/lib/content/editorial-selection";
import { markdownToHtml as renderMarkdownToHtml } from "@/lib/markdown";
import type { CurrentLinkContext } from "@/lib/markdown/current-links";
import { getRouteMap } from "@/lib/posts";
import { afterEach, describe, expect, it, vi } from "vitest";

const TIMEOUT = 20000;

function currentContext(): CurrentLinkContext {
  const source = Object.values(getRouteMap()).find(
    (node) => !node.isAlias && isSelected(node),
  );
  if (!source) throw new Error("Missing selected privacy fixture source");
  return {
    index: buildCurrentSourceIndex([source]),
    source,
    canonicalRoutePath: source.routePath,
    siteOrigins: new Set(["https://buenhyden.github.io"]),
    targets: new Map([[source.routePath, new Set<string>()]]),
  };
}

function markdownToHtml(markdown: string, basePath?: string) {
  return renderMarkdownToHtml(markdown, basePath, undefined, "ko", undefined, {
    context: currentContext(),
  });
}

function useProfile(profile: "development" | "production") {
  vi.stubEnv("BLOG_ENV", profile);
  resetEditorialProfileForTests();
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetEditorialProfileForTests();
});

// A published page carries no Vault path;
// wikilinks render as links or text and no longer fail the build.
describe("private Vault reference guard", () => {
  it(
    "renders note and Vault-root wikilinks in production without a Vault path",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      const html = await markdownToHtml(
        "- [[ZK-react-pattern]] — loop\n- [[20_ZK/23_Permanent/40-life/ZK-x.md]]",
        "blog",
      );
      expect(html).not.toContain("[[");
      expect(html).not.toContain("20_ZK");
    },
  );

  it(
    "fails the production render on a Vault path in link text",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      await expect(
        markdownToHtml("- [see 30_PARA/31_Projects/P-x.md](./x)", "blog"),
      ).rejects.toThrow(/private.*reference/u);
    },
  );

  it(
    "fails the production render on a Vault path in inline code",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      await expect(
        markdownToHtml(
          "- Repo-Local ZK: `20_ZK/23_Permanent/ZK-x.md`",
          "posts",
        ),
      ).rejects.toThrow(/private.*reference/u);
    },
  );

  it(
    "does not fail on code that only looks like a wikilink, or on image embeds",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      await expect(
        markdownToHtml(
          "`x = [[1, 2]]`\n\n```python\ny = [[3]]\n```\n\n![[diagram.png]]",
          "posts",
        ),
      ).resolves.toContain("<code");
    },
  );

  it(
    "does not fail on nested, indented or unclosed code blocks",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      for (const markdown of [
        "1. Check\n\n   ```bash\n   if [[ -f x ]]; then echo ok; fi\n   ```\n",
        "> ```bash\n> [[ -d y ]]\n> ```\n",
        "Text\n\n    [[ -f z ]]\n",
        "```bash\n[[ -f open ]]\n",
      ]) {
        await expect(markdownToHtml(markdown, "posts")).resolves.toContain(
          "<code",
        );
      }
    },
  );

  it(
    "warns and renders under the development profile",
    { timeout: TIMEOUT },
    async () => {
      useProfile("development");
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const html = await markdownToHtml(
        "- Repo-Local ZK: `20_ZK/23_Permanent/ZK-x.md`",
        "posts",
      );
      expect(html).toContain("20_ZK/23_Permanent/ZK-x.md");
      expect(warn.mock.calls.flat().join(" ")).not.toContain("ZK-x.md");
      expect(warn).toHaveBeenCalledWith(
        expect.stringMatching(/private.*reference/u),
      );
    },
  );

  it.each([
    ["plain text", "60_Assets/private-item.png"],
    ["inline code", "`60_Assets/private-item.png`"],
    ["image source", "![private](/60_Assets/private-item.png)"],
    ["encoded image source", "![private](/%36%30_Assets/private-item.png)"],
    [
      "reference image source",
      "![private][asset]\n\n[asset]: /60_Assets/private-item.png",
    ],
  ])(
    "rejects private asset-root values before publishing: %s",
    async (_label, markdown) => {
      useProfile("production");
      await expect(markdownToHtml(markdown, "blog")).rejects.toThrow(
        /private.*reference/u,
      );
    },
    TIMEOUT,
  );

  it(
    "preserves a public root-absolute image",
    async () => {
      useProfile("production");
      const html = await markdownToHtml(
        "![public](/images/public.png)",
        "blog",
      );
      expect(html).toContain("/images/public.png");
      const referenced = await markdownToHtml(
        "![public][asset]\n\n[asset]: /images/public.png",
        "blog",
      );
      expect(referenced).toContain("/images/public.png");
    },
    TIMEOUT,
  );

  it.each([
    [
      "literal inline external link title",
      '[public](https://example.com/x "60_Assets/private-item.png")',
    ],
    [
      "encoded inline external link title",
      '[public](https://example.com/x "60_Assets%2Fprivate-item.png")',
    ],
    [
      "reference external link title",
      '[public][ref]\n\n[ref]: https://example.com/x "60_Assets/private-item.png"',
    ],
  ])(
    "rejects an emitted private %s",
    async (_label, markdown) => {
      useProfile("production");
      await expect(markdownToHtml(markdown, "blog")).rejects.toThrow(
        /private.*reference/u,
      );
    },
    TIMEOUT,
  );

  it(
    "rejects a private title on the selected public route",
    async () => {
      useProfile("production");
      const href = currentContext().canonicalRoutePath;
      await expect(
        markdownToHtml(
          `[public](${href} "60_Assets/private-item.png")`,
          "blog",
        ),
      ).rejects.toThrow(/private.*reference/u);
    },
    TIMEOUT,
  );

  it.each(["60_Assets%2Fprivate.ts", "60_Assets%252Fprivate.ts"])(
    "rejects an emitted encoded private code filename: %s",
    async (fileName) => {
      useProfile("production");
      const markdown = [
        '```ts title="' + fileName + '"',
        "const value = 1;",
        "```",
      ].join("\n");
      await expect(markdownToHtml(markdown, "blog")).rejects.toThrow(
        /private.*reference/u,
      );
    },
    TIMEOUT,
  );

  it(
    "keeps public titles and filenames while ignoring an unused private reference",
    async () => {
      useProfile("production");
      const markdown = [
        '[public](https://example.com/x "Public title")',
        "",
        '[unused]: https://example.com/unused "60_Assets/private-item.png"',
        "",
        '```ts title="src/public.ts"',
        "const value = 1;",
        "```",
      ].join("\n");
      const html = await markdownToHtml(markdown, "blog");
      expect(html).toContain('title="Public title"');
      expect(html).toContain("code-filename");
      expect(html).toContain("src/public.ts");
      expect(html).not.toContain("60_Assets");
    },
    TIMEOUT,
  );
});
