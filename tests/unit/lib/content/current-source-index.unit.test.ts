import { describe, expect, it } from "vitest";
import {
  buildCurrentSourceIndex,
  resolveCurrentSourceLocator,
} from "../../../../src/lib/content/current-source-index";
import type { RouteNode } from "../../../../src/lib/posts";

function node(
  key: string,
  lang = "ko",
  overrides: Partial<RouteNode> = {},
): RouteNode {
  return {
    kind: "page",
    routePath: `${lang === "en" ? "/en" : ""}/posts/entries/${key}/`,
    segments: ["posts", "entries", key],
    lang,
    bundleDir: `entries/${key}`,
    sourcePath: `entries/${key}/index${lang === "en" ? ".en" : ""}.md`,
    meta: {
      title: key,
      date: "2026-01-01",
      draft: false,
      url: `/posts/current/${key}/`,
      aliases: ["/posts/retired/"],
    },
    isIndex: true,
    isBranch: false,
    mediaBasePath: `/posts/entries/${key}/`,
    ...overrides,
  };
}

describe("current source index", () => {
  it.each([
    { lang: "ko", routePath: "/", sourcePath: "_index.md" },
    { lang: "en", routePath: "/en/", sourcePath: "_index.en.md" },
  ])(
    "resolves Home origins with only source identity fields ($lang)",
    (origin) => {
      const ko = node("target");
      const en = node("target", "en");
      const index = buildCurrentSourceIndex([ko, en]);
      const local = origin.lang === "ko" ? ko : en;
      const crossLocale = origin.lang === "ko" ? en : ko;

      expect(
        resolveCurrentSourceLocator(
          index,
          `entries/target/index${origin.lang === "en" ? ".en" : ""}.md`,
          origin,
        ),
      ).toBe(local);
      expect(
        resolveCurrentSourceLocator(index, "posts/entries/target/", origin),
      ).toBe(local);
      expect(
        resolveCurrentSourceLocator(index, crossLocale.routePath, origin),
      ).toBe(crossLocale);
      expect(() =>
        resolveCurrentSourceLocator(index, "../private.md", origin),
      ).toThrow(/escapes/);
    },
  );

  it("indexes exactly the supplied selected identities without mutating them", () => {
    const nodes = [node("a"), node("b"), node("english", "en")];
    const before = JSON.stringify(nodes);
    const index = buildCurrentSourceIndex(nodes);
    for (const target of nodes)
      expect(resolveCurrentSourceLocator(index, target.routePath, target)).toBe(
        target,
      );
    expect(index.files.size).toBe(
      new Set(nodes.map((item) => item.sourcePath)).size,
    );
    expect(
      resolveCurrentSourceLocator(
        index,
        "/posts/entries/unselected/",
        nodes[0],
      ),
    ).toBeNull();
    expect(JSON.stringify(nodes)).toBe(before);
  });

  it("resolves current url and contained relative file, never aliases or history", () => {
    const from = node("from");
    const target = node("target");
    const index = buildCurrentSourceIndex([from, target]);
    expect(
      resolveCurrentSourceLocator(index, "/posts/current/target/", from),
    ).toBe(target);
    expect(resolveCurrentSourceLocator(index, "../target/index.md", from)).toBe(
      target,
    );
    expect(
      resolveCurrentSourceLocator(index, "/posts/retired/", from),
    ).toBeNull();
    const changed = node("target", "ko", {
      meta: { ...target.meta, url: "/posts/changed/" },
    });
    expect(
      resolveCurrentSourceLocator(
        buildCurrentSourceIndex([from, changed]),
        "/posts/current/target/",
        from,
      ),
    ).toBeNull();
  });

  it("uses only explicit path prefixes to override the source locale", () => {
    const ko = node("from");
    const en = node("from", "en");
    const translated = node("target", "en");
    const index = buildCurrentSourceIndex([ko, en, translated]);
    expect(
      resolveCurrentSourceLocator(index, "../target/index.en.md", ko),
    ).toBeNull();
    expect(
      resolveCurrentSourceLocator(index, "../target/index.en.md", en),
    ).toBe(translated);
    expect(
      resolveCurrentSourceLocator(index, "/posts/current/target/", ko),
    ).toBeNull();
    expect(
      resolveCurrentSourceLocator(index, "/en/posts/current/target/", ko),
    ).toBe(translated);
    expect(
      resolveCurrentSourceLocator(index, "/ko/posts/entries/from/", en),
    ).toBe(ko);
    expect(resolveCurrentSourceLocator(index, ko.routePath, en)).toBe(ko);
    expect(resolveCurrentSourceLocator(index, "/posts/current/from/", en)).toBe(
      ko,
    );
  });

  it("rejects duplicate url and cross canonical/url candidates by source identity", () => {
    const a = node("a");
    const b = node("b");
    expect(() =>
      buildCurrentSourceIndex([
        a,
        { ...b, meta: { ...b.meta, url: a.meta.url } },
      ]),
    ).toThrow(/collision/i);
    expect(() =>
      buildCurrentSourceIndex([
        a,
        { ...b, meta: { ...b.meta, url: a.routePath } },
      ]),
    ).toThrow(/collision/i);
    expect(() => buildCurrentSourceIndex([a, a])).not.toThrow();
  });

  it("rejects distinct route and file candidates rather than hiding one", () => {
    const from = node("from", "ko", { sourcePath: "entries/shared/index.md" });
    const file = node("file", "ko", { sourcePath: "entries/shared/target.md" });
    const route = node("route", "ko", {
      meta: {
        title: "route",
        date: "2026-01-01",
        url: "/posts/entries/from/target.md/",
      },
    });
    const index = buildCurrentSourceIndex([from, file, route]);
    expect(() => resolveCurrentSourceLocator(index, "target.md", from)).toThrow(
      /collision/i,
    );
  });

  it("resolves a contained physical file even when the independent URL candidate overflows", () => {
    const from = node("about", "ko", {
      routePath: "/about/",
      segments: ["about"],
      sourcePath: "pages/about/index.md",
    });
    const target = node("target");
    const index = buildCurrentSourceIndex([from, target]);
    expect(
      resolveCurrentSourceLocator(index, "../../entries/target/index.md", from),
    ).toBe(target);
    expect(() =>
      resolveCurrentSourceLocator(
        index,
        "../../../entries/target/index.md",
        from,
      ),
    ).toThrow(/escapes/);
  });

  it.each([false, true])(
    "keeps raw physical percent names distinct in either registration order (%s)",
    (reverse) => {
      const from = node("from");
      const encoded = node("percent-name", "ko", {
        sourcePath: "entries/%61/index.md",
      });
      const plain = node("plain-name", "ko", {
        sourcePath: "entries/a/index.md",
      });
      const nodes = reverse ? [plain, encoded, from] : [from, encoded, plain];
      const index = buildCurrentSourceIndex(nodes);
      expect(index.files.size).toBe(3);
      expect(resolveCurrentSourceLocator(index, "../a/index.md", from)).toBe(
        plain,
      );
      expect(resolveCurrentSourceLocator(index, "../%61/index.md", from)).toBe(
        plain,
      );
      expect(
        resolveCurrentSourceLocator(index, "../%2561/index.md", from),
      ).toBe(encoded);
    },
  );

  it("still rejects distinct URL and raw percent-file candidates", () => {
    const from = node("about", "ko", {
      routePath: "/about/",
      segments: ["about"],
      sourcePath: "pages/about/index.md",
    });
    const file = node("percent-file", "ko", {
      sourcePath: "pages/%61/index.md",
    });
    const route = node("percent-route", "ko", {
      meta: { title: "route", date: "2026-01-01", url: "/%2561/index.md/" },
    });
    const index = buildCurrentSourceIndex([from, file, route]);
    expect(() =>
      resolveCurrentSourceLocator(index, "../%2561/index.md", from),
    ).toThrow(/collision/);
  });

  it.each([
    "%252e%252e/private.md",
    "%252fprivate.md",
    "%25255cprivate.md",
    "%ZZ",
    "../%2e%2e/private.md",
    "../../../private.md",
    "/posts/%2fprivate/",
    "https://example.com/posts/",
    "javascript:alert(1)",
    "//example.com/a",
    "C:/private.md",
    "/posts/../private/",
    "/posts/a/?private=1",
  ])("rejects unsafe locator %s", (locator) => {
    const from = node("from");
    const index = buildCurrentSourceIndex([from]);
    expect(() => resolveCurrentSourceLocator(index, locator, from)).toThrow();
  });
});
