import { buildCurrentSourceIndex } from "@/lib/content/current-source-index";
import type { RouteNode } from "@/lib/posts";
import {
  adaptCurrentLinks,
  resolveAuthoredLink,
  type CurrentLinkContext,
} from "@/lib/markdown/current-links";
import type { Root } from "hast";
import { describe, expect, it } from "vitest";

function node(key: string, lang: "ko" | "en" = "ko", draft = false): RouteNode {
  const prefix = lang === "en" ? "/en" : "";
  return {
    kind: "page",
    routePath: `${prefix}/posts/entries/${key}/`,
    segments: ["posts", "entries", key],
    lang,
    bundleDir: `entries/${key}`,
    sourcePath: `entries/${key}/index${lang === "en" ? ".en" : ""}.md`,
    meta: {
      title: key,
      draft,
      url: `/posts/current/${key}/`,
      aliases: ["/posts/retired/"],
      date: "2026-10-23",
    },
    isIndex: true,
    isBranch: false,
    mediaBasePath: `${prefix}/posts/entries/${key}/`,
  };
}

function fixture(): { context: CurrentLinkContext; target: RouteNode } {
  const from = node("from");
  const target = node("target");
  const en = node("english", "en");
  const draft = node("draft", "ko", true);
  const index = buildCurrentSourceIndex([from, target, en, draft]);
  const targets = new Map<string, ReadonlySet<string>>([
    [from.routePath, new Set(["intro"])],
    [target.routePath, new Set(["intro", "projects"])],
    [en.routePath, new Set(["english"])],
    ["/search/", new Set(["formal-search-query", "formal-search-status"])],
  ]);
  return {
    target,
    context: {
      index,
      source: from,
      canonicalRoutePath: from.routePath,
      siteOrigins: new Set([
        "https://buenhyden.github.io",
        "http://localhost:3000",
      ]),
      targets,
    },
  };
}

function anchorTree(href?: string): Root {
  return {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "a",
        properties: href === undefined ? {} : { href },
        children: [{ type: "text", value: "label" }],
      },
    ],
  };
}

describe("resolveAuthoredLink against current public targets", () => {
  it("rewrites a current source URL to the canonical public route and retains an opaque query", () => {
    const { context, target } = fixture();
    expect(
      resolveAuthoredLink("/posts/current/target/?a=1&b=%2F#intro", context),
    ).toEqual({
      kind: "internal",
      href: `${target.routePath}?a=1&b=%2F#intro`,
    });
    expect(resolveAuthoredLink("../target/index.md#projects", context)).toEqual(
      { kind: "internal", href: `${target.routePath}#projects` },
    );
    expect(
      resolveAuthoredLink(
        "/posts/current/target/?q=two%20words#intro",
        context,
      ),
    ).toEqual({
      kind: "internal",
      href: target.routePath + "?q=two%20words#intro",
    });
    expect(
      resolveAuthoredLink(
        "/search/?q=two%20words%25#formal-search-query",
        context,
      ),
    ).toEqual({
      kind: "internal",
      href: "/search/?q=two%20words%25#formal-search-query",
    });
    const opaqueBackslash = String.raw`/search/?q=a\b`;
    expect(resolveAuthoredLink(opaqueBackslash, context)).toEqual({
      kind: "internal",
      href: opaqueBackslash,
    });
    expect(
      resolveAuthoredLink(
        String.raw`https://buenhyden.github.io/search/?q=a\b`,
        context,
      ),
    ).toEqual({ kind: "internal", href: opaqueBackslash });
  });

  it.each([
    [
      "https://buenhyden.github.io?q=https://example.net/a",
      "/?q=https://example.net/a",
    ],
    ["https://buenhyden.github.io?q=/../", "/?q=/../"],
    [
      "//buenhyden.github.io?q=https://example.net/a",
      "/?q=https://example.net/a",
    ],
    ["//buenhyden.github.io?q=/../", "/?q=/../"],
    ["http://localhost:3000?q=/../", "/?q=/../"],
  ])(
    "preserves a same-origin authority-only opaque query: %s",
    (href, expected) => {
      const { context } = fixture();
      const rooted = {
        ...context,
        targets: new Map([...context.targets, ["/", new Set<string>()]]),
      };
      expect(resolveAuthoredLink(href, rooted)).toEqual({
        kind: "internal",
        href: expected,
      });
    },
  );

  it.each([
    "https://buenhyden.github.io/../?q=safe",
    "https://buenhyden.github.io/%2e%2e/?q=safe",
    "//buenhyden.github.io//posts/?q=safe",
  ])("rejects unsafe absolute paths before an opaque query: %s", (href) => {
    const { context } = fixture();
    expect(() => resolveAuthoredLink(href, context)).toThrow();
  });

  it("resolves absolute cross-locale and actual generated roots", () => {
    const { context } = fixture();
    expect(
      resolveAuthoredLink("/en/posts/entries/english/#english", context),
    ).toEqual({ kind: "internal", href: "/en/posts/entries/english/#english" });
    expect(
      resolveAuthoredLink("/search/#formal-search-status", context),
    ).toEqual({ kind: "internal", href: "/search/#formal-search-status" });
    expect(resolveAuthoredLink("#intro", context)).toEqual({
      kind: "internal",
      href: `${context.canonicalRoutePath}#intro`,
    });
  });

  it("uses presentation identity for local fragments while retaining the source identity for relative files", () => {
    const { context } = fixture();
    const presented = {
      ...context,
      canonicalRoutePath: "/en/about/",
      targets: new Map([
        ...context.targets,
        ["/en/about/", new Set(["skills"])],
      ]),
    };
    expect(resolveAuthoredLink("#skills", presented)).toEqual({
      kind: "internal",
      href: "/en/about/#skills",
    });
    expect(resolveAuthoredLink("../target/index.md", presented)).toEqual({
      kind: "internal",
      href: "/posts/entries/target/",
    });
  });

  it("classifies configured site origins, protocol-relative HTTPS, and external schemes", () => {
    const { context } = fixture();
    expect(
      resolveAuthoredLink(
        "https://buenhyden.github.io/posts/entries/target/#intro",
        context,
      ),
    ).toEqual({ kind: "internal", href: "/posts/entries/target/#intro" });
    expect(
      resolveAuthoredLink(
        "//buenhyden.github.io/posts/entries/target/",
        context,
      ),
    ).toEqual({ kind: "internal", href: "/posts/entries/target/" });
    expect(resolveAuthoredLink("//example.net/out", context)).toEqual({
      kind: "external",
      href: "https://example.net/out",
    });
    for (const href of [
      "https://example.net/out",
      "mailto:a@example.net",
      "tel:+821012345678",
    ]) {
      expect(resolveAuthoredLink(href, context)).toEqual({
        kind: "external",
        href,
      });
    }
  });

  it("does not publish missing, draft, alias-only, or missing-anchor destinations", () => {
    const { context } = fixture();
    expect(resolveAuthoredLink("/posts/missing/", context)).toEqual({
      kind: "unavailable",
      reason: "target",
    });
    expect(resolveAuthoredLink("/posts/entries/draft/", context)).toEqual({
      kind: "unavailable",
      reason: "target",
    });
    expect(resolveAuthoredLink("/posts/retired/", context)).toEqual({
      kind: "unavailable",
      reason: "target",
    });
    expect(
      resolveAuthoredLink("/posts/entries/target/#removed", context),
    ).toEqual({ kind: "unavailable", reason: "anchor" });
  });

  it.each([
    "javascript:alert(1)",
    "data:text/html,unsafe",
    "file:///private",
    "/posts/%2e%2e/private/",
    "/posts/%252e%252e/private/",
    "/posts/%2fprivate/",
    "../%2e%2e/private%2emd",
    "../target%2findex%2emd",
    "../target/%252e%252e/private%2emd",
    "/posts/entries/target/?q=%0Aprivate",
    "/posts/entries/target/?q=20_ZK%2Fsecret",
    "/posts/entries/target/?q=%ZZ",
    "/search/?q=%25ZZ%252F20_ZK%252Fsecret",
    "/search/?q=%25ZZ%250A",
    "https:ghost",
    "https:/ghost",
    "https:\\ghost",
    "C:/private.md",
    "https://user:pass@buenhyden.github.io/posts/entries/target/",
  ])("rejects unsafe or ambiguous authored target %s", (href) => {
    expect(() => resolveAuthoredLink(href, fixture().context)).toThrow();
  });
});

describe("direct current-link adapter guards", () => {
  it.each([
    "/media/draft.md::$DATA",
    "/media/draft.md%3a%3a%24data",
    "/media/draft.MD:notes",
  ])("rejects a colon in an attested local pathname: %s", (href) => {
    const tree = anchorTree(href);
    const anchor = tree.children[0];
    if (anchor.type !== "element") throw new Error("Expected anchor");
    anchor.data = { resolvedAssetHref: href };
    expect(() => adaptCurrentLinks(tree, fixture().context, "en")).toThrow(
      /Unsafe local link path/u,
    );
    expect(() => adaptCurrentLinks(tree, undefined, "ko")).toThrow(
      /Unsafe local link path/u,
    );
  });

  it.each([
    "/media/entries/from/draft.md",
    "/media/entries/from/draft%2emd?download=1#intro",
    "/media/entries/from/draft%2EMD",
    "/media/entries/from/draft.%6d%64",
  ])(
    "does not let attachment attestation bypass document selection for %s",
    (href) => {
      const tree = anchorTree(href);
      const anchor = tree.children[0];
      if (anchor.type !== "element") throw new Error("Expected anchor");
      anchor.data = { resolvedAssetHref: href };
      expect(() => adaptCurrentLinks(tree, undefined, "ko")).toThrow(
        "Current link context required",
      );
      const result = adaptCurrentLinks(tree, fixture().context, "en");
      expect(result.tree.children[0]).toMatchObject({ tagName: "span" });
      expect(result.diagnostics).toMatchObject([{ reason: "target" }]);
      expect(JSON.stringify(result.tree)).not.toContain("resolvedAssetHref");
    },
  );

  it.each([false, true])(
    "preserves only an inspection-attested attachment with context=%s",
    (withContext) => {
      const tree = anchorTree("/media/entries/from/paper.pdf#page=2");
      const anchor = tree.children[0];
      if (anchor.type !== "element") throw new Error("Expected anchor");
      anchor.data = { resolvedAssetHref: String(anchor.properties.href) };
      const result = adaptCurrentLinks(
        tree,
        withContext ? fixture().context : undefined,
        "ko",
      );
      const delivered = result.tree.children[0];
      expect(delivered.type).toBe("element");
      if (delivered.type !== "element") throw new Error("Expected anchor");
      expect(delivered.properties.href).toBe(anchor.properties.href);
      expect(delivered.data?.resolvedAssetHref).toBeUndefined();
      expect(result.diagnostics).toEqual([]);
    },
  );

  it("does not trust a public-looking prefix, authored attribute, wikilink flag, or stale attestation", () => {
    for (const decoration of [
      { properties: {}, data: undefined },
      {
        properties: { resolvedAssetHref: "/media/paper.pdf" },
        data: undefined,
      },
      { properties: {}, data: { resolvedWikilink: true } },
      { properties: {}, data: { resolvedAssetHref: "/media/another.pdf" } },
    ]) {
      const tree = anchorTree("/media/paper.pdf");
      const anchor = tree.children[0];
      if (anchor.type !== "element") throw new Error("Expected anchor");
      Object.assign(anchor.properties, decoration.properties);
      anchor.data = {
        ...decoration.data,
        resolvedAssetHref: decoration.data?.resolvedAssetHref,
      };
      expect(() => adaptCurrentLinks(tree, undefined, "ko")).toThrow();
      const result = adaptCurrentLinks(tree, fixture().context, "ko");
      expect(result.diagnostics).toMatchObject([{ reason: "target" }]);
      expect(result.tree.children[0]).toMatchObject({ tagName: "span" });
    }
  });

  it("keeps strict inspection on an attested attachment", () => {
    const href = "/media/paper.pdf#20_ZK%2Fsecret";
    const tree = anchorTree(href);
    const anchor = tree.children[0];
    if (anchor.type !== "element") throw new Error("Expected anchor");
    anchor.data = { resolvedAssetHref: href };
    expect(() => adaptCurrentLinks(tree, undefined, "ko")).toThrow("Unsafe");
    expect(() => adaptCurrentLinks(tree, fixture().context, "ko")).toThrow(
      "Unsafe",
    );
  });

  it.each([false, true])(
    "rejects an authored empty href with context=%s",
    (withContext) => {
      const context = withContext ? fixture().context : undefined;
      expect(() => adaptCurrentLinks(anchorTree(""), context, "ko")).toThrow();
    },
  );

  it.each(["https:ghost", "https:/ghost", String.raw`https:\ghost`])(
    "rejects ambiguous HTTP spelling in both adapter branches: %s",
    (href) => {
      expect(() =>
        adaptCurrentLinks(anchorTree(href), undefined, "ko"),
      ).toThrow();
      expect(() =>
        adaptCurrentLinks(anchorTree(href), fixture().context, "ko"),
      ).toThrow();
    },
  );

  it("rejects a same-origin URL with literal backslash traversal", () => {
    const href = String.raw`https://buenhyden.github.io\..\blog\from/`;
    expect(() => resolveAuthoredLink(href, fixture().context)).toThrow();
  });

  it("leaves an anchor without href unchanged", () => {
    const tree = anchorTree();
    expect(adaptCurrentLinks(tree, undefined, "ko").tree).toEqual(tree);
    expect(adaptCurrentLinks(tree, fixture().context, "ko").tree).toEqual(tree);
  });
});
