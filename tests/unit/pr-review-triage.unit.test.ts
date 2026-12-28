import fs from "node:fs";
import { describe, expect, it } from "vitest";
import {
  HIGH_RISK_EXACT_PATHS,
  HIGH_RISK_PREFIXES,
  classifyChangedFiles,
  classifyPrSize,
  formatTriageSummary,
  inferReviewTriage,
  isGeneratedOrLockfile,
  isPromotionPullRequest,
  isVersionOnlyChange,
  parseGitNumstat,
  validatePublicationPaths,
} from "../../scripts/lib/git/pr-review-triage.mjs";

describe("PR Review Triage & CI Path Classifier", () => {
  // Every flag a path raises, so a path that loses one of its checks fails here.
  it.each([
    ["docs/05.operations/README.md", ["docs_gov"]],
    [".agents/roles/style-inspector.md", ["docs_gov"]],
    ["src/README.md", ["docs_gov"]],
    ["CHANGELOG.md", ["docs_gov"]],
    // The same file names are published when they sit in content/ or public/.
    ["content/entries/README.md", ["content_config"]],
    ["public/images/README.md", ["content_config"]],
    // Tests read the provider hook code and registries.
    [".claude/hooks/runtime-adapter.mjs", ["app_code", "docs_gov"]],
    [".agents/roles/model-routing-registry.json", ["app_code", "docs_gov"]],
    // A content check runs on the real content when it changes.
    [
      "scripts/validate/content/validate-draft-guard.mjs",
      ["app_code", "content_config", "site"],
    ],
    [
      "scripts/lib/docs/yaml-frontmatter.mjs",
      ["app_code", "content_config", "docs_gov"],
    ],
    // Validators and hook code are code as well as governance.
    ["scripts/validation/validate-agent-imports.mjs", ["app_code", "docs_gov"]],
    ["scripts/lib/docs/section-tree.mjs", ["app_code", "docs_gov"]],
    ["scripts/lib/runtime/session-store.mjs", ["app_code", "docs_gov"]],
    ["scripts/ops/admit-brief.mjs", ["app_code", "docs_gov"]],
    ["scripts/lib/git/pr-review-triage.mjs", ["app_code"]],
    [".husky/pre-commit", ["app_code"]],
    ["tests/unit/streams.unit.test.ts", ["app_code"]],
    ["tests/contracts/corpus.contract.test.ts", ["app_code", "content_config"]],
    ["tests/e2e/static-export.spec.ts", ["app_code", "site"]],
    ["src/components/Header.tsx", ["app_code", "site"]],
    ["src/lib/content-loader.ts", ["app_code", "content_config", "site"]],
    ["package.json", ["app_code", "content_config", "site"]],
    ["package-lock.json", ["app_code", "content_config", "site"]],
    ["content/entries/sample/index.md", ["content_config"]],
    ["config/taxonomy/tag-registry.json", ["content_config"]],
    // The public copy scan in the code job reads config/site.
    ["config/site/site.config.json", ["app_code", "content_config", "site"]],
    [".github/scripts/validate-pages-workflow.mjs", ["app_code", "workflows"]],
    [".github/workflows/ci.yml", ["content_config", "site", "workflows"]],
    [
      ".github/workflows/pages-build-deploy.yml",
      ["content_config", "site", "workflows"],
    ],
    [".github/labeler.yml", ["app_code", "workflows"]],
    ["vitest.config.ts", ["app_code", "content_config", "site"]],
    ["docs/99.templates/registry.json", ["app_code", "docs_gov"]],
    [
      "docs/99.templates/01.contracts/common-document-contract.json",
      ["app_code", "docs_gov"],
    ],
    // The runtime pin contract compares these files.
    [".nvmrc", ["app_code", "content_config", "site"]],
    [".node-version", ["app_code", "content_config", "site"]],
    [".python-version", ["app_code", "content_config", "site"]],
    ["tsconfig.json", ["app_code", "content_config", "site"]],
    ["eslint.config.mjs", ["app_code", "content_config", "site"]],
    [".github/workflows/labeler.yml", ["content_config", "workflows"]],
    [
      "docs/00.workspace/05.environment/0002-environment-charter.md",
      ["content_config", "docs_gov"],
    ],
    // An unlisted path takes the site checks rather than none.
    ["some-new-file.txt", ["app_code", "site"]],
  ])("routes %s to %j", (file, expected) => {
    const flags = classifyChangedFiles([file]);
    const raised = Object.entries(flags)
      .filter(([, value]) => value)
      .map(([name]) => name);
    expect(raised.sort()).toEqual(expected);
  });

  it("recognizes a version-only change by content, not by branch name", () => {
    const files = [
      ".release-please-manifest.json",
      "CHANGELOG.md",
      "package-lock.json",
      "package.json",
    ];
    const at =
      (version: string, dependency = "1.0.0") =>
      (file: string) => {
        const dependencies = { next: dependency };
        return file === "package.json"
          ? JSON.stringify({ name: "blog", version, dependencies })
          : JSON.stringify({
              name: "blog",
              version,
              packages: { "": { version, dependencies } },
            });
      };

    expect(isVersionOnlyChange(files, at("0.1.0"), at("0.2.0"))).toBe(true);
    expect(isVersionOnlyChange(files, at("0.1.0"), at("0.2.0", "2.0.0"))).toBe(
      false,
    );
    expect(
      isVersionOnlyChange(
        [...files, "src/app/page.tsx"],
        at("0.1.0"),
        at("0.2.0"),
      ),
    ).toBe(false);
    expect(
      isVersionOnlyChange(files, at("0.1.0"), () => {
        throw new Error("the file was deleted");
      }),
    ).toBe(false);
    expect(isVersionOnlyChange([], at("0.1.0"), at("0.2.0"))).toBe(false);
    expect(classifyChangedFiles(files, { versionOnly: true })).toEqual({
      app_code: false,
      content_config: false,
      docs_gov: true,
      workflows: false,
      site: false,
    });
  });

  it("treats only this repository's own dev branch as a promotion", () => {
    const own = {
      eventName: "pull_request",
      targetBranch: "main",
      headRef: "dev",
      headRepo: "owner/blog",
      baseRepo: "owner/blog",
    };
    expect(isPromotionPullRequest(own)).toBe(true);
    expect(isPromotionPullRequest({ ...own, headRepo: "stranger/blog" })).toBe(
      false,
    );
    expect(isPromotionPullRequest({ ...own, headRepo: "" })).toBe(false);
    expect(isPromotionPullRequest({ ...own, headRepo: "", baseRepo: "" })).toBe(
      false,
    );
    expect(isPromotionPullRequest({ ...own, headRef: "hotfix/x" })).toBe(false);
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

  it("reads only the lower-case publication/ prefix as a publication", () => {
    // Any other spelling skips the path gate, so it must keep the full E2E run.
    expect(
      validatePublicationPaths("Publication/x", ["src/app/page.tsx"])
        .isPublication,
    ).toBe(false);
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

  it("labels the same high-risk paths as the triage", () => {
    const rule = fs
      .readFileSync(".github/labeler.yml", "utf8")
      .split(/^"/mu)
      .find((block) => block.startsWith('risk: high"'));
    const labelled = [...(rule ?? "").matchAll(/^ {10}- "(.+)"$/gmu)].map(
      ([, glob]) => glob,
    );
    expect(labelled.sort()).toEqual(
      [
        ...HIGH_RISK_EXACT_PATHS,
        ...HIGH_RISK_PREFIXES.map((prefix) => `${prefix}**/*`),
      ].sort(),
    );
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
      "scripts/ops/agent-hook-runtime.mjs",
      "AGENTS.md",
      "CLAUDE.md",
      "RTK.md",
      "scripts/setup/materialize-agent-provider-adapters.mjs",
      "scripts/validate/content/validate-draft-guard.mjs",
      "scripts/validation/validate-repository-boundary.mjs",
      "scripts/audit/verify-static-export.mjs",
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
        site: false,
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
    expect(summary).toContain('`"src/app/layout.tsx"`');
  });
});
