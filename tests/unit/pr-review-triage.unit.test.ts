import { describe, expect, it } from "vitest";
import {
  classifyChangedFiles,
  classifyPrSize,
  formatTriageSummary,
  inferReviewTriage,
  isGeneratedOrLockfile,
  parseGitNumstat,
  validatePublicationPaths,
} from "../../scripts/lib/git/pr-review-triage.mjs";

describe("PR Review Triage & CI Path Classifier", () => {
  it("classifies docs, workflows, content/config, and dual-boundary files accurately", () => {
    expect(
      classifyChangedFiles([
        "docs/05.operations/01.guides/0003-code-review-and-pr-guide.md",
        "docs/05.operations/README.md",
        ".agents/roles/style-inspector.md",
        "README.md",
      ]),
    ).toEqual({
      app_code: false,
      content_config: false,
      docs_gov: true,
      workflows: false,
    });

    expect(
      classifyChangedFiles([
        "src/lib/content-loader.ts",
        "tests/contracts/content-and-boundary.contract.test.ts",
      ]),
    ).toEqual({
      app_code: true,
      content_config: true,
      docs_gov: false,
      workflows: false,
    });

    expect(classifyChangedFiles([".github/workflows/ci.yml"])).toEqual({
      app_code: false,
      content_config: false,
      docs_gov: false,
      workflows: true,
    });

    expect(
      classifyChangedFiles([
        "content/entries/sample/index.md",
        "config/taxonomy/tag-registry.json",
      ]),
    ).toEqual({
      app_code: false,
      content_config: true,
      docs_gov: false,
      workflows: false,
    });

    expect(classifyChangedFiles(["src/components/Header.tsx"])).toEqual({
      app_code: true,
      content_config: false,
      docs_gov: false,
      workflows: false,
    });
  });

  it("parses git numstat and computes PR size buckets while excluding generated/lockfile noise", () => {
    const entries = parseGitNumstat(
      [
        "120\t30\tsrc/components/Header.tsx",
        "5000\t4500\tpackage-lock.json",
        "800\t200\tpublic/search-index.ko.json",
        "-\t-\tpublic/images/content/photo.webp",
      ].join("\n"),
    );

    expect(entries).toHaveLength(4);
    expect(isGeneratedOrLockfile("package-lock.json")).toBe(true);
    expect(isGeneratedOrLockfile("src/generated/image-manifest.json")).toBe(
      true,
    );
    expect(isGeneratedOrLockfile("src/components/Header.tsx")).toBe(false);

    const size = classifyPrSize(entries);
    expect(size).toEqual({
      bucket: "S",
      effectiveLines: 150,
      totalFiles: 4,
      ignoredFiles: 3,
      exceedsSoftLimit: false,
    });

    expect(
      classifyPrSize([{ path: "src/a.ts", added: 30, deleted: 10 }]).bucket,
    ).toBe("XS");
    expect(
      classifyPrSize([{ path: "src/a.ts", added: 350, deleted: 50 }]).bucket,
    ).toBe("M");
    expect(
      classifyPrSize([{ path: "src/a.ts", added: 600, deleted: 100 }]),
    ).toMatchObject({
      bucket: "L",
      exceedsSoftLimit: true,
    });
    expect(
      classifyPrSize([{ path: "src/a.ts", added: 900, deleted: 300 }]).bucket,
    ).toBe("XL");
  });

  it("enforces publication/* allowed-paths-only boundary", () => {
    expect(
      validatePublicationPaths("feature/add-feature", [
        "src/app/page.tsx",
        "config/taxonomy/tag-registry.json",
      ]),
    ).toEqual({
      isPublication: false,
      valid: true,
      disallowedFiles: [],
    });

    expect(
      validatePublicationPaths("publication/2026-12-post", [
        "content/entries/post-1/index.md",
        "content/entries/post-1/index.en.md",
        "public/images/content/post-1/hero.webp",
        "config/taxonomy/tag-registry.json",
      ]),
    ).toEqual({
      isPublication: true,
      valid: true,
      disallowedFiles: [],
    });

    expect(
      validatePublicationPaths("publication/2026-12-bad", [
        "content/entries/post-1/index.md",
        "src/lib/seo.ts",
        ".github/workflows/ci.yml",
      ]),
    ).toEqual({
      isPublication: true,
      valid: false,
      disallowedFiles: ["src/lib/seo.ts", ".github/workflows/ci.yml"],
    });
  });

  it("infers risk tier and semantic focus areas accurately", () => {
    expect(
      inferReviewTriage({
        files: [
          "docs/05.operations/01.guides/0003-code-review-and-pr-guide.md",
        ],
        headRef: "feature/docs-guide",
        isPromotion: false,
      }),
    ).toEqual({
      riskTier: "Low",
      focusAreas: ["Documentation & Lifecycle"],
    });

    expect(
      inferReviewTriage({
        files: [
          "src/components/ArticleCard.tsx",
          "tests/unit/search.unit.test.ts",
        ],
        headRef: "feature/card-polish",
        isPromotion: false,
      }),
    ).toEqual({
      riskTier: "Medium",
      focusAreas: ["Design System & UI/CLS", "Tests & Automation"],
    });

    const highRisk = inferReviewTriage({
      files: [".github/workflows/ci.yml", "src/lib/safe-json-ld.ts"],
      headRef: "feature/ci-hardening",
      isPromotion: false,
    });
    expect(highRisk.riskTier).toBe("High");
    expect(highRisk.focusAreas).toContain("Security & Trust Boundary");
    expect(highRisk.focusAreas).toContain("Actions & CI Governance");

    for (const file of [
      ".agents/roles/qa-engineer.md",
      ".claude/settings.json",
      ".codex/hooks.json",
    ]) {
      const agentConfig = inferReviewTriage({
        files: [file],
        headRef: "feature/agents",
        isPromotion: false,
      });
      expect(agentConfig.riskTier).toBe("High");
      expect(agentConfig.focusAreas).toContain("Security & Trust Boundary");
    }

    const publication = inferReviewTriage({
      files: ["content/posts/new-post/ko.md"],
      headRef: "publication/new-post",
      isPromotion: false,
    });
    expect(publication.riskTier).toBe("High");
  });

  it("formats a markdown step summary with soft-limit note and publication gate status", () => {
    const summary = formatTriageSummary({
      targetBranch: "main",
      headRef: "publication/new-post",
      isPromotion: false,
      flags: {
        app_code: false,
        content_config: true,
        docs_gov: false,
        workflows: false,
      },
      size: {
        bucket: "L",
        effectiveLines: 620,
        totalFiles: 3,
        ignoredFiles: 0,
        exceedsSoftLimit: true,
      },
      triage: {
        riskTier: "High",
        focusAreas: [
          "Security & Trust Boundary",
          "Content & Publication Boundary",
        ],
      },
      publicationCheck: {
        isPublication: true,
        valid: false,
        disallowedFiles: ["src/app/layout.tsx"],
      },
    });

    expect(summary).toContain("## CI Tier Routing & PR Review Triage");
    expect(summary).toContain("**L** (620 lines");
    expect(summary).toContain("0003-code-review-and-pr-guide.md");
    expect(summary).toContain("**FAILED**");
    expect(summary).toContain("`src/app/layout.tsx`");
  });
});
