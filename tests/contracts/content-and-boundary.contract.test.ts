import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  buildStaticSearchIndex,
  loadAllContent,
  type LocaleContentBundle,
} from "@/lib/content-loader";

const REPO_ROOT = process.cwd();

describe("Content Corpus, Search Partition Contracts", () => {
  let corpus: { ko: LocaleContentBundle; en: LocaleContentBundle };

  // Parse the published bilingual corpus once per suite to avoid redundant Shiki passes.
  beforeAll(async () => {
    corpus = await loadAllContent({ repoRoot: REPO_ROOT });
  });

  it("ensures every entry tag is registered in config/taxonomy/tag-registry.json and zero drafts leak", () => {
    const tagRegistryPath = path.join(
      REPO_ROOT,
      "config",
      "taxonomy",
      "tag-registry.json",
    );
    const registry = JSON.parse(fs.readFileSync(tagRegistryPath, "utf8")) as {
      tags: Array<{ id: string; aliases?: string[] }>;
    };
    const allowedTags = new Set<string>();
    for (const t of registry.tags) {
      allowedTags.add(t.id);
      for (const alias of t.aliases ?? []) allowedTags.add(alias);
    }
    expect(allowedTags.size).toBeGreaterThan(0);
    expect(corpus.ko.entries.length).toBeGreaterThan(0);
    expect(corpus.en.entries.length).toBeGreaterThan(0);

    for (const bundle of [corpus.ko, corpus.en]) {
      for (const entry of bundle.entries) {
        expect(entry.draft).toBe(false);
        for (const tag of entry.tags) {
          expect(
            allowedTags.has(tag),
            `Unregistered tag "${tag}" in ${entry.slug}`,
          ).toBe(true);
        }
      }
    }
  });

  it("lists every published series post in its series, at its own place", () => {
    for (const { series, entries } of [corpus.ko, corpus.en]) {
      const fromPosts = entries
        .filter((post) => post.series)
        .map((post) => `${post.series} ${post.seriesPart} ${post.slug}`);
      const fromSeries = series.flatMap(({ slug, entries: slugs }) =>
        slugs.map((post, i) => `${slug} ${i + 1} ${post}`),
      );
      expect(fromPosts.length).toBeGreaterThan(0);
      // A listed post may still be a draft; a published one that is not listed would lose its series box.
      expect(fromSeries).toEqual(expect.arrayContaining(fromPosts));
    }
  });

  it("writes the same search index for the same content at any time", () => {
    vi.useFakeTimers();
    try {
      const [first, second] = ["2026-01-01", "2027-06-30"].map((day) => {
        vi.setSystemTime(new Date(day));
        return JSON.stringify(buildStaticSearchIndex(corpus.ko));
      });
      expect(second).toBe(first);
    } finally {
      vi.useRealTimers();
    }
  });

  it("guarantees zero cross-locale leakage in generated static search indexes", () => {
    const koIndex = buildStaticSearchIndex(corpus.ko);
    const enIndex = buildStaticSearchIndex(corpus.en);

    expect(koIndex.locale).toBe("ko");
    expect(enIndex.locale).toBe("en");
    expect(
      koIndex.documents.every(
        (d) => d.locale === "ko" && d.url.startsWith("/ko/"),
      ),
    ).toBe(true);
    expect(
      enIndex.documents.every(
        (d) => d.locale === "en" && d.url.startsWith("/en/"),
      ),
    ).toBe(true);
  });

  it("takes a picture only from an address that every page can load", () => {
    const { properties } = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "config/schemas/content-entry.schema.json"),
        "utf8",
      ),
    ) as { properties: { cover: { pattern: string } } };
    const cover = new RegExp(properties.cover.pattern);
    expect("/images/content/a.webp").toMatch(cover);
    expect("https://example.com/a.webp").toMatch(cover);
    for (const wrong of ["images/a.webp", "./a.webp", "//example.com/a.webp"]) {
      expect(wrong).not.toMatch(cover);
    }
  });
});
