import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  buildStaticSearchIndex,
  loadAllContent,
  type LocaleContentBundle,
} from "@/lib/content-loader";

const REPO_ROOT = process.cwd();

describe("Content Corpus, Search Partition & Source Hygiene Contracts", () => {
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

  it("refuses dev/sandbox and business-specific source files inside src/", () => {
    const walkSrc = (dir: string): string[] => {
      if (!fs.existsSync(dir)) return [];
      const files: string[] = [];
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) files.push(...walkSrc(full));
        else files.push(path.relative(REPO_ROOT, full).replace(/\\/g, "/"));
      }
      return files;
    };

    const srcFiles = walkSrc(path.join(REPO_ROOT, "src"));
    for (const rel of srcFiles) {
      expect(rel).not.toMatch(
        /nano-vault-overrides|DevPreviewBar|secrets\.ts|\.business\.tsx?$/i,
      );
    }
  });
});
