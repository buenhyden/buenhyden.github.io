// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildStaticSearchIndex,
  loadAllContent,
  loadRenderingProfiles,
  resolveTopicProfile,
} from "@/lib/content-loader";

const REPO_ROOT = process.cwd();

describe("Content & Public Boundary Contracts", () => {
  it("validates every config JSON and Markdown frontmatter against config/schemas/*.schema.json", async () => {
    const { validateConfigContracts } =
      await import("../../scripts/validate/validate-config-contracts.mjs");
    const result = await validateConfigContracts({ repoRoot: REPO_ROOT });
    expect(result.errors).toEqual([]);
    expect(result.checkedFiles).toBeGreaterThanOrEqual(70);
  });

  it("enforces TOPIC_PROFILE_POLICY (DRP) defaults and allowed profile fallbacks", () => {
    const policy = loadRenderingProfiles(REPO_ROOT);
    expect(policy.policyCode).toBe("DRP");
    expect(policy.policyName).toBe("TOPIC_PROFILE_POLICY");

    // Valid pair stays intact
    const valid = resolveTopicProfile("tech", "tech-spec", policy);
    expect(valid.profile).toBe("tech-spec");
    expect(valid.fellBack).toBe(false);

    // Disallowed profile falls back cleanly to topic's defaultProfile
    const fallback = resolveTopicProfile("tech", "critique", policy);
    expect(fallback.fellBack).toBe(true);
    expect(fallback.profile).toBe(policy.topicPolicy.tech.defaultProfile);

    // Missing profile resolves to topic defaultProfile
    const omitted = resolveTopicProfile("travel", undefined, policy);
    expect(omitted.profile).toBe(policy.topicPolicy.travel.defaultProfile);
  });

  it("ensures every entry tag is registered in config/taxonomy/tag-registry.json and zero drafts leak", async () => {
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

    const { ko, en } = await loadAllContent({ repoRoot: REPO_ROOT });
    expect(ko.entries.length).toBeGreaterThan(0);
    expect(en.entries.length).toBeGreaterThan(0);

    for (const bundle of [ko, en]) {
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

  it("guarantees zero cross-locale leakage in generated static search indexes", async () => {
    const { ko, en } = await loadAllContent({ repoRoot: REPO_ROOT });
    const koIndex = buildStaticSearchIndex(ko);
    const enIndex = buildStaticSearchIndex(en);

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

  it("refuses business-only roots and dev/sandbox artifacts inside the public blog repository", () => {
    const forbiddenPaths = [
      "api",
      "business-content",
      "config/business",
      ".github/workflows/business-site-deploy.yml",
      "public/sw.js",
      "src/lib/secrets.ts",
    ];
    for (const rel of forbiddenPaths) {
      expect(
        fs.existsSync(path.join(REPO_ROOT, rel)),
        `Forbidden path exists: ${rel}`,
      ).toBe(false);
    }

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
