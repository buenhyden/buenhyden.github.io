import { validateSkillResourceGraph } from "./skill-resource-graph.mjs";
import { WEB_ROOT } from "../workspace/repository-layout.mjs";
import { readdir, readFile, readlink, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { lstatIfPresent } from "./provider-runtime-surface.mjs";
import { parseMarkdownDocument } from "../docs/governed-markdown-parsing.mjs";
import { projectSkillMetadata } from "../docs/skill-metadata.mjs";

const require = createRequire(join(WEB_ROOT, "package.json"));
const yaml = require("js-yaml");

export const GOVERNANCE_SKILL_ROOT = ".agents/skills";
export const GOVERNANCE_SKILL_PROFILE_ID = "governance/skill";
export const GOVERNANCE_SKILL_FILENAME = "SKILL.md";

/**
 * The bundled-resource directories from Anthropic's Skill guide. They exist so a
 * Skill can hold tier-3 material — read only when needed — instead of paying for it
 * in the SKILL.md body that loads on every activation.
 *
 * The allowlist stays closed, and membership here is permission to hold content, not
 * permission to duplicate it. The repository gate selects and aggregates checks; a Skill bundle may own
 * its dedicated helper without duplicating it at the root. Stage 99 owns shapes, and
 * `00_System/Templates/**` still owns Vault and content templates. A bundled file
 * that restates any of those creates a second owner, which is the failure these
 * directories are most likely to introduce, so `skill-discovery-contract.test.mjs`
 * requires each bundled file to be reachable from its SKILL.md; an unreferenced copy
 * cannot accumulate unnoticed.
 */
export const GOVERNANCE_SKILL_BUNDLE_DIRECTORIES = Object.freeze([
  "scripts",
  "references",
  "assets",
]);

/**
 * A provider's own discovery policy has nowhere else to live, because the provider
 * reads it from the Skill folder. It stays a closed map rather than a flag a Skill
 * can set for itself, so adding a native surface is a reviewed change to this
 * contract and not a side effect of creating a folder.
 */
export const GOVERNANCE_SKILL_NATIVE_SUPPORT = Object.freeze({
  "vault-organizer": Object.freeze({
    directory: "agents",
    file: "openai.yaml",
    policy: Object.freeze({
      policy: Object.freeze({ allow_implicit_invocation: false }),
    }),
  }),
});

const finding = (code, message) => ({ code, message });

export function matchesSkillProviderTarget(
  target,
  expected,
  platform = process.platform,
) {
  return (
    (platform === "win32" ? target.replace(/\\/gu, "/") : target) === expected
  );
}

function governanceSkillProfiles(registry) {
  return Array.isArray(registry?.profiles)
    ? registry.profiles.filter(({ id }) => id === GOVERNANCE_SKILL_PROFILE_ID)
    : [];
}

export function compileGovernanceSkillRuntimeContract(registry) {
  const profiles = governanceSkillProfiles(registry);
  if (profiles.length !== 1) {
    throw new Error(
      `Expected exactly one semantic profile: ${GOVERNANCE_SKILL_PROFILE_ID}; found ${profiles.length}`,
    );
  }
  const [profile] = profiles;
  if (profile.enforcement !== "semantic-enforced") {
    throw new Error(`${GOVERNANCE_SKILL_PROFILE_ID} must be semantic-enforced`);
  }
  const required = new Set(profile.frontmatter?.required ?? []);
  for (const key of ["name", "description", "status", "artifact_id"]) {
    if (!required.has(key)) {
      throw new Error(
        `${GOVERNANCE_SKILL_PROFILE_ID} must require frontmatter key: ${key}`,
      );
    }
  }
  const allowedStatuses = new Set(
    profile.frontmatter.properties?.status?.enum ?? [],
  );
  if (allowedStatuses.size === 0) {
    throw new Error(
      `${GOVERNANCE_SKILL_PROFILE_ID} must declare status values.`,
    );
  }
  return Object.freeze({
    profileId: GOVERNANCE_SKILL_PROFILE_ID,
    serialization: profile.frontmatter.serialization,
    allowedStatuses,
    requiredHeadings: Object.freeze([...(profile.sections?.required ?? [])]),
  });
}

export function validateGovernanceSkillRuntimeDocument({
  contract,
  folderName,
  frontmatter,
  headings,
} = {}) {
  if (!contract || !frontmatter || !Array.isArray(headings)) {
    throw new TypeError(
      "Governance skill runtime validation requires contract, frontmatter, and headings.",
    );
  }
  const findings = [];
  const projected = projectSkillMetadata(
    { frontmatter, frontmatterKeys: Object.keys(frontmatter), findings: [] },
    { frontmatter: { serialization: contract.serialization } },
  );
  findings.push(...projected.findings);
  frontmatter = projected.frontmatter;
  if (frontmatter.name !== folderName) {
    findings.push(
      finding(
        "SKILL_NAME",
        `frontmatter name must match folder name '${folderName}'`,
      ),
    );
  }
  if (
    typeof frontmatter.description !== "string" ||
    frontmatter.description.trim().length === 0
  ) {
    findings.push(
      finding("SKILL_DESCRIPTION", "missing description frontmatter field"),
    );
  }
  if (!contract.allowedStatuses.has(frontmatter.status)) {
    findings.push(
      finding(
        "SKILL_STATUS",
        `frontmatter status must be one of: ${[...contract.allowedStatuses].join(", ")}`,
      ),
    );
  }
  const expectedArtifactId = `GOV-SKILL-${folderName.toUpperCase()}`;
  if (frontmatter.artifact_id !== expectedArtifactId) {
    findings.push(
      finding(
        "SKILL_ARTIFACT_ID",
        `frontmatter artifact_id must be '${expectedArtifactId}'`,
      ),
    );
  }
  const presentHeadings = new Set(headings);
  for (const heading of contract.requiredHeadings) {
    if (!presentHeadings.has(heading)) {
      findings.push(
        finding(
          "SKILL_SECTION",
          `missing shared governance section: ## ${heading}`,
        ),
      );
    }
  }
  return findings;
}

export function validateGovernanceSkillRuntimeSource({
  contract,
  folderName,
  text,
  sourcePath,
} = {}) {
  if (typeof text !== "string" || typeof sourcePath !== "string") {
    throw new TypeError(
      "Governance skill runtime source validation requires text and sourcePath.",
    );
  }
  const filenameFindings =
    sourcePath.split("/").at(-1) === GOVERNANCE_SKILL_FILENAME
      ? []
      : [
          finding(
            "SKILL_FILENAME",
            `canonical skill filename must be ${GOVERNANCE_SKILL_FILENAME}`,
          ),
        ];
  const pathFolderName = sourcePath.split("/").at(-2);
  const pathFindings =
    pathFolderName === folderName
      ? []
      : [
          finding(
            "SKILL_PATH",
            `skill folder must match runtime folder name '${folderName}'`,
          ),
        ];
  const parsed = parseMarkdownDocument(text, sourcePath);
  const parserFindings = parsed.findings.map(({ code, message }) =>
    finding(code, message),
  );
  const headings = parsed.headings
    .filter(({ level }) => level === 2)
    .map(({ text: heading }) => heading);
  return [
    ...filenameFindings,
    ...pathFindings,
    ...parserFindings,
    ...validateGovernanceSkillRuntimeDocument({
      contract,
      folderName,
      frontmatter: parsed.frontmatter,
      headings,
    }),
  ];
}

export async function validateGovernanceSkillLayout({ repoRoot }) {
  const findings = [];
  const skillNames = [];
  const add = (code, path, message) => findings.push({ code, path, message });
  const root = join(repoRoot, GOVERNANCE_SKILL_ROOT);
  if (!(await lstatIfPresent(root))?.isDirectory()) {
    add(
      "SKILL_LAYOUT",
      GOVERNANCE_SKILL_ROOT,
      "Canonical Skills must have a real directory root.",
    );
    return { findings, skillNames };
  }
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (entry.name === "README.md" && entry.isFile()) continue;
    const skillPath = GOVERNANCE_SKILL_ROOT + "/" + entry.name;
    if (!entry.isDirectory() || !/^[a-z]+(?:-[a-z]+)*$/u.test(entry.name)) {
      add(
        "SKILL_LAYOUT",
        skillPath,
        "Skill packages must be real lower-kebab-case directories.",
      );
      continue;
    }
    skillNames.push(entry.name);
    const children = await readdir(join(root, entry.name), {
      withFileTypes: true,
    });
    const native = GOVERNANCE_SKILL_NATIVE_SUPPORT[entry.name];
    const nativePolicy = native !== undefined;
    const bundles = children.filter((child) =>
      GOVERNANCE_SKILL_BUNDLE_DIRECTORIES.includes(child.name),
    );
    const allowed = [
      GOVERNANCE_SKILL_FILENAME,
      ...bundles.map((child) => child.name),
      ...(nativePolicy ? [native.directory] : []),
    ];
    if (
      children.length !== allowed.length ||
      children.some((child) => !allowed.includes(child.name)) ||
      !children
        .find((child) => child.name === GOVERNANCE_SKILL_FILENAME)
        ?.isFile() ||
      (nativePolicy &&
        !children
          .find((child) => child.name === native.directory)
          ?.isDirectory())
    ) {
      add(
        "SKILL_LAYOUT",
        skillPath,
        `Skill packages admit ${GOVERNANCE_SKILL_FILENAME}, the bundled directories ${GOVERNANCE_SKILL_BUNDLE_DIRECTORIES.join(", ")}, and their registered native support path.`,
      );
      continue;
    }
    // A bundled name that is a file, or a directory holding nothing, is the empty
    // symmetry these directories should avoid rather than create.
    for (const bundle of bundles) {
      const bundlePath = skillPath + "/" + bundle.name;
      if (!bundle.isDirectory()) {
        add(
          "SKILL_LAYOUT",
          bundlePath,
          "A bundled resource name must be a real directory.",
        );
        continue;
      }
      if ((await readdir(join(repoRoot, bundlePath))).length === 0) {
        add(
          "SKILL_LAYOUT",
          bundlePath,
          "A bundled resource directory must hold content.",
        );
      }
    }
    const resources = await validateSkillResourceGraph({
      repoRoot,
      skillRoot: skillPath,
    });
    findings.push(
      ...resources.findings.map((item) => ({
        ...item,
        path: skillPath + "/" + item.path,
      })),
    );
    if (nativePolicy) {
      const supportPath = skillPath + "/" + native.directory;
      const support = await readdir(join(repoRoot, supportPath), {
        withFileTypes: true,
      });
      if (
        support.length !== 1 ||
        support[0].name !== native.file ||
        !support[0].isFile()
      ) {
        add(
          "SKILL_LAYOUT",
          supportPath,
          `The registered support directory admits only a regular ${native.file}.`,
        );
        continue;
      }
      const policyPath = supportPath + "/" + native.file;
      try {
        const policy = yaml.load(
          await readFile(join(repoRoot, policyPath), "utf8"),
        );
        if (JSON.stringify(policy) !== JSON.stringify(native.policy)) {
          throw new Error(
            `Native policy must equal ${JSON.stringify(native.policy)} exactly.`,
          );
        }
      } catch (error) {
        if (error.code) throw error;
        add(
          "SKILL_NATIVE_POLICY",
          policyPath,
          "Vault organizer requires the closed explicit-invocation native policy.",
        );
      }
    }
  }
  if (await lstatIfPresent(join(repoRoot, ".codex/skills"))) {
    add(
      "SKILL_REDUNDANT_CODEX_VIEW",
      ".codex/skills",
      "Codex must discover canonical Skills without a redundant provider view.",
    );
  }
  const claudeRoot = join(repoRoot, ".claude/skills");
  if (
    !(await lstatIfPresent(join(repoRoot, ".claude")))?.isDirectory() ||
    !(await lstatIfPresent(claudeRoot))?.isDirectory()
  ) {
    add(
      "SKILL_PROVIDER_LINK",
      ".claude/skills",
      "Claude Skills require a real directory containing per-Skill links.",
    );
    return { findings, skillNames };
  }
  const links = await readdir(claudeRoot, { withFileTypes: true });
  for (const name of new Set([
    ...skillNames,
    ...links.map((entry) => entry.name),
  ])) {
    const linkPath = ".claude/skills/" + name;
    const link = links.find((entry) => entry.name === name);
    if (!skillNames.includes(name) || !link?.isSymbolicLink()) {
      add(
        "SKILL_PROVIDER_LINK",
        linkPath,
        "Claude Skill membership must equal the canonical packages through symbolic links.",
      );
      continue;
    }
    const target = "../../.agents/skills/" + name;
    if (
      !matchesSkillProviderTarget(
        await readlink(join(repoRoot, linkPath)),
        target,
      )
    ) {
      add(
        "SKILL_PROVIDER_LINK",
        linkPath,
        "Claude Skill link must target exactly " + target + ".",
      );
      continue;
    }
    if (
      (await realpath(join(repoRoot, linkPath))) !==
      (await realpath(join(root, name)))
    ) {
      add(
        "SKILL_PROVIDER_LINK",
        linkPath,
        "Claude Skill link must resolve to its exact canonical package.",
      );
    }
  }
  return { findings, skillNames: skillNames.sort() };
}
