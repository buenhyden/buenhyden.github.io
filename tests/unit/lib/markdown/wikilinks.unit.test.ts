import { buildCurrentSourceIndex } from "@/lib/content/current-source-index";
import type { CurrentLinkContext } from "@/lib/markdown/current-links";
import type { RouteNode } from "@/lib/posts";
import {
  buildWikilinkIndex,
  resolveWikilink,
  wikilinksToText,
} from "../../../../scripts/lib/content/wikilinks.mjs";
import { markdownToHtml } from "@/lib/markdown";
import { resetEditorialProfileForTests } from "@/lib/content/editorial-selection";
import { afterEach, describe, expect, it, vi } from "vitest";

const TIMEOUT = 20000;

// A hand-written route map: expectations come from the wikilink rules, not from
// the resolver under test.
function node(
  routePath: string,
  lang: string,
  sourcePath: string,
  meta: Record<string, unknown>,
  extra: Record<string, unknown> = {},
) {
  return { kind: "page", routePath, lang, sourcePath, meta, ...extra };
}

const routeMap = {
  "/posts/a/": node("/posts/a/", "ko", "entries/a/index.md", {
    title: "A 제목",
    draft: false,
    zk_source: "20_ZK/23_Permanent/10-learning/ZK-a.md",
  }),
  "/en/posts/a/": node("/en/posts/a/", "en", "entries/a/index.en.md", {
    title: "A title",
    draft: false,
  }),
  "/old-a/": node(
    "/old-a/",
    "ko",
    "entries/a/index.md",
    { title: "A 제목", draft: false },
    { isAlias: true, canonicalRoutePath: "/posts/a/" },
  ),
  "/posts/b/": node("/posts/b/", "ko", "entries/b/index.md", {
    title: "B 초안",
    draft: true,
    zk_source: "[[20_ZK/23_Permanent/ZK-b]]",
  }),
  "/posts/c/": node("/posts/c/", "ko", "entries/c/index.md", {
    title: "C",
    draft: false,
  }),
  "/posts/d1/": node("/posts/d1/", "ko", "entries/d1/index.md", {
    title: "D1",
    draft: false,
    zk_source: "20_ZK/23_Permanent/ZK-d.md",
  }),
  "/posts/d2/": node("/posts/d2/", "ko", "entries/d2/index.md", {
    title: "D2",
    draft: false,
    zk_source: "20_ZK/23_Permanent/ZK-d.md",
  }),
  "/posts/e/": node("/posts/e/", "ko", "entries/e/index.md", {
    title: "E 공개",
    draft: false,
  }),
  "/en/posts/e/": node("/en/posts/e/", "en", "entries/e/index.en.md", {
    title: "E draft",
    draft: true,
  }),
  "/posts/topic/": node(
    "/posts/topic/",
    "ko",
    "entries/topic/index.md",
    {
      type: "content/topic",
      title: "토픽",
      draft: false,
      zk_source: "20_ZK/23_Permanent/ZK-shared.md",
    },
    { kind: "section" },
  ),
  "/blog/shared/": node("/blog/shared/", "ko", "entries/shared/index.md", {
    type: "content/blog",
    title: "공유 블로그",
    draft: false,
    zk_source: "20_ZK/23_Permanent/ZK-shared.md",
  }),
  "/posts/": node(
    "/posts/",
    "ko",
    "collections/posts/_index.md",
    { title: "Posts", draft: false },
    { kind: "section" },
  ),
};

const index = buildWikilinkIndex(routeMap, {
  defaultLang: "ko",
  profile: "production",
});
const resolve = (inner: string, lang = "ko") =>
  resolveWikilink(inner, index, { lang });

describe("wikilink resolution", () => {
  it("links a published content path, with or without .md, to its canonical url", () => {
    const a = { href: "/posts/a/", text: "A 제목" };
    expect(resolve("content/entries/a/index")).toEqual(a);
    expect(resolve("content/entries/a/index.md")).toEqual(a);
    expect(resolve("content/entries/a/index#Intro")).toEqual(a);
    expect(resolve("content/entries/a/index|읽기")).toEqual({
      href: "/posts/a/",
      text: "읽기",
    });
    expect(resolve("content/collections/posts/_index")).toEqual({
      href: "/posts/",
      text: "Posts",
    });
  });

  it("uses the page locale and falls back to the default locale", () => {
    expect(resolve("content/entries/a/index", "en")).toEqual({
      href: "/en/posts/a/",
      text: "A title",
    });
    expect(resolve("content/entries/a/index.en.md", "ko")).toEqual({
      href: "/posts/a/",
      text: "A 제목",
    });
    expect(resolve("content/entries/c/index", "en")).toEqual({
      href: "/posts/c/",
      text: "C",
    });
    // Author decision L10: a draft page-locale version falls back to the published one.
    expect(resolve("content/entries/e/index", "en")).toEqual({
      href: "/posts/e/",
      text: "E 공개",
    });
  });

  it("links a ZK note through the one document whose zk_source it is", () => {
    const a = { href: "/posts/a/", text: "A 제목" };
    expect(resolve("ZK-a")).toEqual(a);
    expect(resolve("20_ZK/23_Permanent/10-learning/ZK-a")).toEqual(a);
    expect(resolve("20_ZK/23_Permanent/10-learning/ZK-a.md")).toEqual(a);
  });

  // Author decision L12: a note shared by a posts topic and Blog/TIL pages links the topic.
  it("resolves a note shared with a posts topic to the topic", () => {
    expect(resolve("ZK-shared")).toEqual({
      href: "/posts/topic/",
      text: "토픽",
    });
  });

  it("links a draft only in the development profile, which shows drafts", () => {
    const development = buildWikilinkIndex(routeMap, {
      defaultLang: "ko",
      profile: "development",
    });
    expect(
      resolveWikilink("content/entries/b/index", development, { lang: "ko" }),
    ).toEqual({
      href: "/posts/b/",
      text: "B 초안",
    });
    // @ts-expect-error -- the profile is required; this checks the runtime guard.
    expect(() => buildWikilinkIndex(routeMap, { defaultLang: "ko" })).toThrow(
      /profile/u,
    );
  });

  it("renders a draft, missing, ambiguous or Vault target as text", () => {
    expect(resolve("content/entries/b/index")).toEqual({ text: "B 초안" });
    expect(resolve("ZK-b")).toEqual({ text: "B 초안" });
    expect(resolve("ZK-d")).toEqual({ text: "ZK-d" });
    expect(resolve("ZK-missing")).toEqual({ text: "ZK-missing" });
    expect(resolve("content/entries/zzz/index|대체")).toEqual({ text: "대체" });
    expect(resolve("00_System/Contracts/Foo.md")).toEqual({ text: "Foo" });
    // Author decision M3: no ZK note title; the file name is shown.
    expect(resolve("20_ZK/23_Permanent/ZK-t")).toEqual({ text: "ZK-t" });
    expect(resolve("20_ZK/../30_PARA/P-x")).toEqual({ text: "P-x" });
  });

  it("never shows an empty text", () => {
    expect(resolve("#Intro")).toEqual({ text: "Intro" });
  });

  it("links an http(s) target out", () => {
    expect(resolve("https://example.com/x")).toEqual({
      href: "https://example.com/x",
      text: "https://example.com/x",
    });
    expect(resolve("http://example.com|예시")).toEqual({
      href: "http://example.com",
      text: "예시",
    });
  });

  it("gives search and excerpt text without brackets or Vault paths", () => {
    expect(
      wikilinksToText(
        "See [[ZK-a]], [[20_ZK/x/ZK-q\\|큐]] and ![[img.png]].",
        (inner: string) => resolve(inner).text,
      ),
    ).toBe("See A 제목, 큐 and ![[img.png]].");
  });

  // Review L5: code keeps `[[…]]` in plain text as it does on the page.
  it("leaves wikilinks in code as written in plain text", () => {
    expect(
      wikilinksToText(
        "`[[ZK-a]]` [[ZK-a]]\n```py\nx = [[ZK-a]]\n```\n~~~\n[[ZK-a]]\n~~~\n[[ZK-a]]",
        (inner: string) => resolve(inner).text,
      ),
    ).toBe(
      "`[[ZK-a]]` A 제목\n```py\nx = [[ZK-a]]\n```\n~~~\n[[ZK-a]]\n~~~\nA 제목",
    );
  });
});

function useProfile(profile: "development" | "production") {
  vi.stubEnv("BLOG_ENV", profile);
  resetEditorialProfileForTests();
}

afterEach(() => {
  vi.unstubAllEnvs();
  resetEditorialProfileForTests();
});

const plainText = (html: string) => html.replace(/<[^>]*>/gu, "");

const selectedSource: RouteNode = {
  kind: "page",
  routePath: "/posts/a/",
  segments: ["posts", "a"],
  bundleDir: "entries/a",
  lang: "ko",
  sourcePath: "entries/a/index.md",
  meta: { title: "A 제목", date: "2026-01-01", draft: false },
  isIndex: true,
  isBranch: false,
  mediaBasePath: "/posts/a/",
};
const renderContext: CurrentLinkContext = {
  index: buildCurrentSourceIndex([selectedSource]),
  source: selectedSource,
  canonicalRoutePath: selectedSource.routePath,
  siteOrigins: new Set(["https://example.test"]),
  targets: new Map([[selectedSource.routePath, new Set<string>()]]),
};

describe("rendered wikilinks", () => {
  it(
    "keeps wikilink syntax in code byte for byte",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      const html = await markdownToHtml(
        "Inline `[[a]]`.\n\n```python\nb = [[1, 2], [3]]\n```\n",
        "posts",
      );
      expect(plainText(html)).toContain("[[a]]");
      expect(plainText(html)).toContain("b = [[1, 2], [3]]");
    },
  );

  it(
    "renders unresolved and Vault targets as text in production, and links out",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      const html = await markdownToHtml(
        "- [[ZK-unknown-note]]\n- [[20_ZK/23_Permanent/40-life/ZK-x.md]]\n- [[https://example.com|ex]]\n",
        "posts",
        undefined,
        "ko",
        undefined,
        { context: renderContext },
      );
      expect(plainText(html)).toContain("ZK-unknown-note");
      expect(plainText(html)).toContain("ZK-x");
      expect(html).not.toContain("20_ZK");
      expect(html).not.toContain("[[");
      expect(html).toMatch(
        /<a href="https:\/\/example\.com"[^>]*target="_blank"[^>]*>ex<\/a>/u,
      );
    },
  );

  it(
    "shows the alias of a wikilink inside a table cell",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "| a |\n| --- |\n| [[content/entries/zzz/index\\|대체]] |\n",
        "posts",
        undefined,
        "ko",
        undefined,
        { context: renderContext },
      );
      expect(plainText(html)).toContain("대체");
      expect(html).not.toContain("zzz");
    },
  );
});
