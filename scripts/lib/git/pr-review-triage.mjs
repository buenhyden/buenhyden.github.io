import { execFileSync } from "node:child_process";
import fs from "node:fs";

const DOCS_GOV_ROOT_FILES = new Set([
  "README.md",
  "PRODUCT.md",
  "DESIGN.md",
  "AGENTS.md",
  "CLAUDE.md",
  "RTK.md",
  "CHANGELOG.md",
]);

const DOCS_GOV_PREFIXES = ["docs/", ".agents/", ".claude/", ".codex/"];

// Validators and hook code: linted and tested as code, and run by the document job.
const GOVERNANCE_CODE_PREFIXES = [
  "scripts/validation/",
  "scripts/lib/docs/",
  "scripts/lib/runtime/",
  "scripts/ops/",
  "scripts/setup/",
];

// Code whose change can also break the content contracts.
const CODE_AND_CONTENT_PATHS = new Set([
  "src/lib/content-loader.ts",
  "vitest.config.ts",
  "package.json",
  "package-lock.json",
]);

// Checks that read the real content, and the libraries they import.
const CONTENT_CHECK_PATHS = [
  "scripts/validate/",
  "scripts/lib/workspace/",
  "scripts/lib/docs/yaml-frontmatter.mjs",
];

// runtime-pins.contract.test.ts compares these. They select the contract tests
// only; whether the site must be built is decided by the other flags.
const RUNTIME_PIN_PATHS = [
  "package.json",
  ".nvmrc",
  ".node-version",
  ".python-version",
  "tsconfig.json",
  "eslint.config.mjs",
  ".github/workflows/",
  "docs/00.workspace/05.environment/0002-environment-charter.md",
];

// Provider hook code, registries and contracts that unit and integration tests read.
const PROVIDER_CODE =
  /^(?:\.(?:agents|claude|codex)\/.+\.(?:mjs|json)|docs\/99\.templates\/.+\.json)$/u;

// Code that never reaches the exported site or its browser tests.
const NON_SITE_CODE_PREFIXES = [
  ".husky/",
  "scripts/lib/git/",
  "scripts/lib/qa/",
  "tests/unit/",
  "tests/integration/",
];

const SITE_WORKFLOWS = new Set([
  ".github/workflows/ci.yml",
  ".github/workflows/pages-build-deploy.yml",
]);

const RELEASE_FILES = new Set([
  ".release-please-manifest.json",
  "CHANGELOG.md",
  "package-lock.json",
  "package.json",
]);

const GENERATED_EXACT_PATHS = new Set([
  "package-lock.json",
  "public/search-index.ko.json",
  "public/search-index.en.json",
  "public/sitemap.xml",
  "public/rss.ko.xml",
  "public/rss.en.xml",
  "public/feed.xml",
]);

const PUBLICATION_ALLOWED_PREFIXES = [
  "content/",
  "public/images/content/",
  "config/taxonomy/",
];

// The one list of high-risk paths; a unit test keeps `.github/labeler.yml` equal to it.
export const HIGH_RISK_EXACT_PATHS = new Set([
  "AGENTS.md",
  "CLAUDE.md",
  "RTK.md",
  "src/lib/content-loader.ts",
  "src/lib/safe-json-ld.ts",
  "src/lib/seo.ts",
  "next.config.ts",
  "package.json",
  "package-lock.json",
  ".npmrc",
  ".nvmrc",
  "scripts/audit/verify-static-export.mjs",
  "scripts/validate/content/validate-draft-guard.mjs",
  "scripts/validation/validate-repository-boundary.mjs",
]);

export const HIGH_RISK_PREFIXES = [
  ".github/",
  ".husky/",
  ".agents/",
  ".claude/",
  ".codex/",
  "docs/00.workspace/",
  "scripts/lib/git/",
  "scripts/lib/runtime/",
  "scripts/ops/",
  "scripts/setup/",
];

const MEDIUM_RISK_PREFIXES = [
  "src/",
  "scripts/",
  "config/",
  "content/",
  "public/images/content/",
  "tests/",
  "docs/02.architecture/",
  "docs/03.specs/",
];

/**
 * Normalize a repository-relative path to forward slashes without leading "./".
 * @param {string} filePath
 * @returns {string}
 */
function normalizePath(filePath) {
  return String(filePath ?? "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\.\//, "");
}

/**
 * Check whether a file path is a nested README/AGENTS/CLAUDE governance file.
 * Under content/ and public/ the same name is a published file, not a guide.
 * @param {string} file
 * @returns {boolean}
 */
function isNestedGovernanceMarkdown(file) {
  return (
    !/^(?:content|public)\//u.test(file) &&
    /\/(?:README|AGENTS|CLAUDE)\.md$/u.test(file)
  );
}

/**
 * Classify changed files into the CI routing flags read by `.github/workflows/ci.yml`.
 * `site` marks a change that can alter the exported site or how it is built and
 * tested; an unlisted path raises it, so a new path takes more checks, not fewer.
 * @param {string[]} files
 * @param {{ versionOnly?: boolean }} [options]
 * @returns {{ app_code: boolean, content_config: boolean, docs_gov: boolean, workflows: boolean, site: boolean, pins: boolean }}
 */
export function classifyChangedFiles(files, { versionOnly = false } = {}) {
  const flags = {
    app_code: false,
    content_config: false,
    docs_gov: false,
    workflows: false,
    site: false,
    pins: false,
  };
  // The same tree already passed the code and site checks under its old number.
  if (versionOnly) return { ...flags, docs_gov: true };

  for (const rawFile of files) {
    const file = normalizePath(rawFile);
    if (!file) continue;
    const under = (prefix) => file.startsWith(prefix);

    if (
      DOCS_GOV_ROOT_FILES.has(file) ||
      isNestedGovernanceMarkdown(file) ||
      DOCS_GOV_PREFIXES.some(under)
    ) {
      flags.docs_gov = true;
      if (PROVIDER_CODE.test(file)) flags.app_code = true;
    } else if (GOVERNANCE_CODE_PREFIXES.some(under)) {
      flags.docs_gov = true;
      flags.app_code = true;
    } else if (CODE_AND_CONTENT_PATHS.has(file) || under("config/site/")) {
      flags.app_code = true;
      flags.content_config = true;
      flags.site = true;
    } else if (under("tests/contracts/")) {
      flags.app_code = true;
      flags.content_config = true;
    } else if (
      under("content/") ||
      under("config/") ||
      under("public/") ||
      under("src/generated/")
    ) {
      flags.content_config = true;
    } else if (under(".github/")) {
      flags.workflows = true;
      // A unit test compares the labeler with the high-risk list above.
      if (under(".github/scripts/") || file === ".github/labeler.yml")
        flags.app_code = true;
      if (SITE_WORKFLOWS.has(file)) flags.site = true;
    } else {
      flags.app_code = true;
      if (!NON_SITE_CODE_PREFIXES.some(under)) flags.site = true;
    }
    if (CONTENT_CHECK_PATHS.some(under)) flags.content_config = true;
    if (RUNTIME_PIN_PATHS.some(under)) flags.pins = true;
  }

  return flags;
}

/**
 * True when a change only moves the release version, as the Release Please pull
 * request does. Decided from file content, so no branch
 * name can claim it. An unreadable file is not a version-only change.
 * @param {string[]} files
 * @param {(file: string) => string} readBase
 * @param {(file: string) => string} readHead
 * @returns {boolean}
 */
export function isVersionOnlyChange(files, readBase, readHead) {
  const changed = files.map(normalizePath).filter(Boolean);
  if (!changed.includes("package.json")) return false;
  if (!changed.every((file) => RELEASE_FILES.has(file))) return false;

  const withoutVersion = (text) => {
    const parsed = JSON.parse(text);
    delete parsed.version;
    if (parsed.packages?.[""]) delete parsed.packages[""].version;
    return JSON.stringify(parsed);
  };
  try {
    return changed
      .filter((file) => file.startsWith("package"))
      .every(
        (file) =>
          withoutVersion(readBase(file)) === withoutVersion(readHead(file)),
      );
  } catch {
    return false;
  }
}

/**
 * True for a `dev -> main` pull request from this repository. A fork can name a
 * branch `dev` too, and its code never passed the checks on this `dev`.
 * @param {{ eventName: string, targetBranch: string, headRef: string, headRepo: string, baseRepo: string }} params
 * @returns {boolean}
 */
export function isPromotionPullRequest({
  eventName,
  targetBranch,
  headRef,
  headRepo,
  baseRepo,
}) {
  return (
    eventName === "pull_request" &&
    targetBranch === "main" &&
    headRef === "dev" &&
    headRepo !== "" &&
    headRepo === baseRepo
  );
}

/**
 * Return true if a file is generated output or a lockfile that should not inflate PR diff size.
 * @param {string} filePath
 * @returns {boolean}
 */
export function isGeneratedOrLockfile(filePath) {
  const file = normalizePath(filePath);
  return GENERATED_EXACT_PATHS.has(file) || file.startsWith("src/generated/");
}

/**
 * Parse `git diff --numstat` output into structured entries.
 * @param {string} output
 * @returns {Array<{ path: string, added: number, deleted: number, binary: boolean }>}
 */
export function parseGitNumstat(output) {
  /** @type {Array<{ path: string, added: number, deleted: number, binary: boolean }>} */
  const entries = [];
  for (const rawLine of String(output ?? "").split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (!line) continue;
    const parts = line.split("\t");
    if (parts.length < 3) continue;
    const [addedRaw, deletedRaw, ...pathParts] = parts;
    const filePath = normalizePath(pathParts.join("\t"));
    const binary = addedRaw === "-" || deletedRaw === "-";
    entries.push({
      path: filePath,
      added: binary ? 0 : Number.parseInt(addedRaw, 10) || 0,
      deleted: binary ? 0 : Number.parseInt(deletedRaw, 10) || 0,
      binary,
    });
  }
  return entries;
}

/**
 * Compute PR size bucket (`XS` | `S` | `M` | `L` | `XL`) excluding generated/lockfile noise.
 * @param {Array<{ path: string, added: number, deleted: number, binary?: boolean }>} entries
 * @returns {{ bucket: "XS" | "S" | "M" | "L" | "XL", effectiveLines: number, totalFiles: number, ignoredFiles: number, exceedsSoftLimit: boolean }}
 */
export function classifyPrSize(entries) {
  let effectiveLines = 0;
  let ignoredFiles = 0;

  for (const entry of entries) {
    if (entry.binary || isGeneratedOrLockfile(entry.path)) {
      ignoredFiles += 1;
      continue;
    }
    effectiveLines += (entry.added || 0) + (entry.deleted || 0);
  }

  /** @type {"XS" | "S" | "M" | "L" | "XL"} */
  let bucket = "XL";
  if (effectiveLines <= 50) bucket = "XS";
  else if (effectiveLines <= 200) bucket = "S";
  else if (effectiveLines <= 500) bucket = "M";
  else if (effectiveLines <= 1000) bucket = "L";

  return {
    bucket,
    effectiveLines,
    totalFiles: entries.length,
    ignoredFiles,
    exceedsSoftLimit: effectiveLines > 500,
  };
}

/**
 * Validate that a `publication/*` branch touches ONLY allowed publication paths.
 * @param {string} headRef
 * @param {string[]} files
 * @returns {{ isPublication: boolean, valid: boolean, disallowedFiles: string[] }}
 */
export function validatePublicationPaths(headRef, files) {
  const normalizedRef = String(headRef ?? "").trim();
  const isPublication = normalizedRef.startsWith("publication/");
  if (!isPublication) {
    return { isPublication: false, valid: true, disallowedFiles: [] };
  }

  const disallowedFiles = [];
  for (const rawFile of files) {
    const file = normalizePath(rawFile);
    if (!file) continue;
    const allowed = PUBLICATION_ALLOWED_PREFIXES.some((prefix) =>
      file.startsWith(prefix),
    );
    if (!allowed) {
      disallowedFiles.push(file);
    }
  }

  return {
    isPublication: true,
    valid: disallowedFiles.length === 0,
    disallowedFiles,
  };
}

/**
 * Infer minimum Risk Tier and semantic review focus areas from changed paths and branch metadata.
 * @param {{ files: string[], headRef: string, isPromotion: boolean }} params
 * @returns {{ riskTier: "Low" | "Medium" | "High", focusAreas: string[] }}
 */
export function inferReviewTriage({ files, headRef, isPromotion }) {
  const normalizedFiles = files.map(normalizePath).filter(Boolean);
  const normalizedRef = String(headRef ?? "").trim();
  /** @type {"Low" | "Medium" | "High"} */
  let riskTier = "Low";

  const isHighRisk =
    normalizedRef.startsWith("hotfix/") ||
    normalizedRef.startsWith("publication/") ||
    normalizedFiles.some(
      (file) =>
        HIGH_RISK_EXACT_PATHS.has(file) ||
        HIGH_RISK_PREFIXES.some((prefix) => file.startsWith(prefix)),
    );

  const isMediumRisk =
    isPromotion ||
    normalizedFiles.some((file) =>
      MEDIUM_RISK_PREFIXES.some((prefix) => file.startsWith(prefix)),
    );

  if (isHighRisk) riskTier = "High";
  else if (isMediumRisk) riskTier = "Medium";

  /** @type {Set<string>} */
  const focus = new Set();

  if (
    normalizedRef.startsWith("publication/") ||
    normalizedFiles.some(
      (file) =>
        HIGH_RISK_EXACT_PATHS.has(file) ||
        (!file.startsWith("docs/") &&
          HIGH_RISK_PREFIXES.some((prefix) => file.startsWith(prefix))),
    )
  ) {
    focus.add("Security & Trust Boundary");
  }
  if (
    normalizedFiles.some(
      (file) => file.startsWith(".github/") || file.startsWith(".husky/"),
    )
  ) {
    focus.add("Actions & CI Governance");
  }
  if (
    normalizedFiles.some(
      (file) =>
        file.startsWith("src/components/") || file.startsWith("src/app/"),
    )
  ) {
    focus.add("Design System & UI/CLS");
  }
  if (
    normalizedRef.startsWith("publication/") ||
    normalizedFiles.some(
      (file) =>
        file.startsWith("content/") ||
        file.startsWith("public/images/content/") ||
        file.startsWith("config/taxonomy/"),
    )
  ) {
    focus.add("Content & Publication Boundary");
  }
  if (
    normalizedFiles.some(
      (file) =>
        file.startsWith("src/lib/") ||
        file.startsWith("config/schemas/") ||
        file.startsWith("docs/00.workspace/") ||
        file.startsWith("docs/02.architecture/") ||
        file.startsWith("docs/03.specs/"),
    )
  ) {
    focus.add("Architecture & Contracts");
  }
  if (
    normalizedFiles.some(
      (file) => file.startsWith("tests/") || file.startsWith("scripts/"),
    )
  ) {
    focus.add("Tests & Automation");
  }
  if (
    normalizedFiles.some(
      (file) =>
        DOCS_GOV_ROOT_FILES.has(file) ||
        isNestedGovernanceMarkdown(file) ||
        file.startsWith("docs/") ||
        file.startsWith(".agents/"),
    )
  ) {
    focus.add("Documentation & Lifecycle");
  }

  if (focus.size === 0) {
    focus.add("General Maintainability");
  }

  return {
    riskTier,
    focusAreas: [...focus],
  };
}

/**
 * Render Markdown summary for GitHub Actions step summary.
 * @param {{
 *   targetBranch: string,
 *   headRef: string,
 *   isPromotion: boolean,
 *   flags: { app_code: boolean, content_config: boolean, docs_gov: boolean, workflows: boolean, site: boolean, pins: boolean },
 *   size: { bucket: string, effectiveLines: number, totalFiles: number, ignoredFiles: number, exceedsSoftLimit: boolean },
 *   triage: { riskTier: string, focusAreas: string[] },
 *   publicationCheck: { isPublication: boolean, valid: boolean, disallowedFiles: string[] },
 * }} data
 * @returns {string}
 */
export function formatTriageSummary({
  targetBranch,
  headRef,
  isPromotion,
  flags,
  size,
  triage,
  publicationCheck,
}) {
  const lines = [
    "## CI Tier Routing & PR Review Triage",
    "",
    "| Item | Value |",
    "| --- | --- |",
    `| Target branch | \`${targetBranch}\` |`,
    `| Head branch | \`${headRef || "n/a"}\` |`,
    `| Promotion (\`dev -> main\`) | \`${isPromotion}\` |`,
    `| Diff size (non-generated) | **${size.bucket}** (${size.effectiveLines} lines across ${size.totalFiles} files; ${size.ignoredFiles} generated/binary excluded) |`,
    `| Minimum Risk Tier | **${triage.riskTier}** |`,
    `| Recommended review focus | ${triage.focusAreas.join(", ")} |`,
    "",
    "### Routed CI Flags",
    `- App/test/script code changed: \`${flags.app_code}\``,
    `- Content/config/media changed: \`${flags.content_config}\``,
    `- Docs/governance changed: \`${flags.docs_gov}\``,
    `- Workflows/GitHub meta changed: \`${flags.workflows}\``,
    `- Exported site affected: \`${flags.site}\``,
    `- Runtime pins or their sources changed: \`${flags.pins}\``,
  ];

  if (size.exceedsSoftLimit && !isPromotion) {
    lines.push(
      "",
      `> [!NOTE] Diff size is **${size.bucket}** (${size.effectiveLines} non-generated lines > 500 soft guideline). Consider splitting unrelated concerns into smaller reviewable PRs (see \`docs/05.operations/01.guides/0003-code-review-and-pr-guide.md\`).`,
    );
  }

  if (publicationCheck.isPublication) {
    if (publicationCheck.valid) {
      lines.push(
        "",
        "### Publication Path Gate",
        "- Passed: all changed files stay within `content/**`, `public/images/content/**`, or `config/taxonomy/**`.",
      );
    } else {
      lines.push(
        "",
        "### Publication Path Gate",
        `- **FAILED**: \`publication/*\` PRs may only change \`content/**\`, \`public/images/content/**\`, or \`config/taxonomy/**\`. Disallowed files:`,
        // Quoted: a file name may hold a line break that forges a summary line.
        ...publicationCheck.disallowedFiles.map(
          (file) => `  - \`${JSON.stringify(file)}\``,
        ),
      );
    }
  }

  return `${lines.join("\n")}\n`;
}

/**
 * Execute git diff commands and emit GITHUB_OUTPUT / GITHUB_STEP_SUMMARY.
 */
function runCli() {
  const eventName = process.env.EVENT_NAME ?? "";
  const baseRef = (process.env.BASE_REF ?? "").trim();
  const headRef = (process.env.HEAD_REF ?? "").trim();
  const githubOutput = process.env.GITHUB_OUTPUT ?? "";
  const githubStepSummary = process.env.GITHUB_STEP_SUMMARY ?? "";

  const targetBranch = baseRef || "main";
  const isPromotion = isPromotionPullRequest({
    eventName,
    targetBranch,
    headRef,
    headRepo: (process.env.HEAD_REPO ?? "").trim(),
    baseRepo: (process.env.GITHUB_REPOSITORY ?? "").trim(),
  });

  const git = (...args) =>
    execFileSync("git", args, {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
  // A pull request run checks out its merge into the current base. The event's
  // base.sha can be older and would count what the base gained since. ^2 fails
  // when HEAD is not that merge.
  let baseSha = "";
  if (eventName === "pull_request") {
    git("rev-parse", "--verify", "--quiet", "HEAD^2");
    baseSha = git("rev-parse", "HEAD^1").trim();
    // After a change of the target branch, HEAD could still be the merge into
    // the previous one, whose files the publication gate would not see.
    git(
      "merge-base",
      "--is-ancestor",
      baseSha,
      `refs/remotes/origin/${targetBranch}`,
    );
  }

  /** @type {string[]} */
  let changedFiles = [];
  /** @type {Array<{ path: string, added: number, deleted: number, binary: boolean }>} */
  let numstatEntries = [];
  let flags = {
    app_code: true,
    content_config: true,
    docs_gov: true,
    workflows: true,
    site: true,
    pins: true,
  };

  if (baseSha) {
    const range = `${baseSha}...HEAD`;
    // --no-renames lists the path a moved file left, which needs its checks too.
    changedFiles = git("diff", "--name-only", "--no-renames", "-z", range)
      .split("\0")
      .map(normalizePath)
      .filter(Boolean);
    numstatEntries = parseGitNumstat(git("diff", "--numstat", range));

    flags = classifyChangedFiles(changedFiles, {
      versionOnly: isVersionOnlyChange(
        changedFiles,
        (file) => git("show", `${baseSha}:${file}`),
        (file) => git("show", `HEAD:${file}`),
      ),
    });
  }

  const size = classifyPrSize(numstatEntries);
  const triage = inferReviewTriage({
    files: changedFiles,
    headRef,
    isPromotion,
  });
  const publicationCheck = validatePublicationPaths(headRef, changedFiles);

  const outputLines = [
    `app_code=${flags.app_code}`,
    `content_config=${flags.content_config}`,
    `docs_gov=${flags.docs_gov}`,
    `workflows=${flags.workflows}`,
    `site=${flags.site}`,
    `pins=${flags.pins}`,
    `base_sha=${baseSha}`,
    `target_branch=${targetBranch}`,
    `is_promotion=${isPromotion}`,
    `is_publication=${publicationCheck.isPublication}`,
  ];

  if (githubOutput) {
    fs.appendFileSync(githubOutput, `${outputLines.join("\n")}\n`, "utf8");
  }

  const summary = formatTriageSummary({
    targetBranch,
    headRef,
    isPromotion,
    flags,
    size,
    triage,
    publicationCheck,
  });

  if (githubStepSummary) {
    fs.appendFileSync(githubStepSummary, summary, "utf8");
  } else {
    process.stdout.write(summary);
  }

  if (!publicationCheck.valid) {
    process.stderr.write(
      `[publication-path-gate] Disallowed files in ${headRef}:\n${publicationCheck.disallowedFiles
        .map((file) => `  - ${JSON.stringify(file)}`)
        .join("\n")}\n`,
    );
    process.exit(1);
  }
}

if (import.meta.main) {
  runCli();
}
