import { load as loadYaml } from "js-yaml";
import { validateSkillResourceGraph } from "./skill-resource-graph.mjs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join, posix } from "node:path";
import { lstatIfPresent } from "./provider-runtime-surface.mjs";
import { parseMarkdownDocument } from "../docs/governed-markdown-parsing.mjs";
import { projectSkillMetadata } from "../docs/skill-metadata.mjs";

export const GOVERNANCE_SKILL_ROOT = ".agents/skills";
export const GOVERNANCE_SKILL_PROFILE_ID = "governance/skill";
export const GOVERNANCE_SKILL_FILENAME = "SKILL.md";
export const GOVERNANCE_SKILL_METADATA_DIRECTORY = "agents";
export const GOVERNANCE_SKILL_CODEX_INTERFACE_FILENAME = "openai.yaml";
export const GOVERNANCE_SKILL_CODEX_INTERFACE_PATH = `${GOVERNANCE_SKILL_METADATA_DIRECTORY}/${GOVERNANCE_SKILL_CODEX_INTERFACE_FILENAME}`;

/**
 * The bundled-resource directories from Anthropic's Skill guide. They exist so a
 * Skill can hold tier-3 material — read only when needed — instead of paying for it
 * in the SKILL.md body that loads on every activation.
 *
 * The allowlist stays closed, and membership here is permission to hold content, not
 * permission to duplicate it. The repository gate selects and aggregates checks; a Skill bundle may own
 * its dedicated helper without duplicating it at the root. Stage 99 owns shapes. A bundled file
 * that restates any of those creates a second owner, which is the failure these
 * directories are most likely to introduce, so `skill-resource-graph.mjs` reports
 * every bundled file that is unreachable from its SKILL.md; an unreferenced copy
 * cannot accumulate unnoticed.
 */
export const GOVERNANCE_SKILL_BUNDLE_DIRECTORIES = Object.freeze([
  "scripts",
  "references",
  "assets",
  "examples",
]);

const CODEX_INTERFACE_TOP_KEYS = new Set([
  "interface",
  "policy",
  "dependencies",
]);
const MAX_SHORT_DESCRIPTION_LENGTH = 140;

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

/**
 * Validate OpenAI Codex `agents/openai.yaml` metadata for one Skill.
 */
export function validateCodexSkillInterface({ text, skillName } = {}) {
  const findings = [];
  if (typeof text !== "string" || text.trim().length === 0) {
    return [
      finding(
        "SKILL_CODEX_INTERFACE",
        `${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH} must be non-empty YAML.`,
      ),
    ];
  }
  let parsed;
  try {
    parsed = loadYaml(text);
  } catch (error) {
    return [
      finding(
        "SKILL_CODEX_INTERFACE",
        `${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH} has invalid YAML: ${error.message}`,
      ),
    ];
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return [
      finding(
        "SKILL_CODEX_INTERFACE",
        `${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH} must be a YAML mapping.`,
      ),
    ];
  }
  for (const key of Object.keys(parsed)) {
    if (!CODEX_INTERFACE_TOP_KEYS.has(key)) {
      findings.push(
        finding(
          "SKILL_CODEX_INTERFACE",
          `${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH} contains unsupported top-level key '${key}'.`,
        ),
      );
    }
  }
  const ui = parsed.interface;
  if (!ui || typeof ui !== "object" || Array.isArray(ui)) {
    findings.push(
      finding(
        "SKILL_CODEX_INTERFACE",
        `${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH} must declare an interface mapping.`,
      ),
    );
  } else {
    if (
      typeof ui.display_name !== "string" ||
      ui.display_name.trim().length === 0
    ) {
      findings.push(
        finding(
          "SKILL_CODEX_INTERFACE",
          `${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH} requires non-empty interface.display_name.`,
        ),
      );
    }
    if (
      typeof ui.short_description !== "string" ||
      ui.short_description.trim().length === 0 ||
      ui.short_description.length > MAX_SHORT_DESCRIPTION_LENGTH
    ) {
      findings.push(
        finding(
          "SKILL_CODEX_INTERFACE",
          `${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH} requires interface.short_description (1..${MAX_SHORT_DESCRIPTION_LENGTH} chars).`,
        ),
      );
    }
    if (
      typeof ui.default_prompt !== "string" ||
      ui.default_prompt.trim().length === 0 ||
      (typeof skillName === "string" &&
        !ui.default_prompt.includes(`$${skillName}`))
    ) {
      findings.push(
        finding(
          "SKILL_CODEX_INTERFACE",
          `${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH} requires interface.default_prompt naming $${skillName}.`,
        ),
      );
    }
  }
  const policy = parsed.policy;
  if (
    !policy ||
    typeof policy !== "object" ||
    Array.isArray(policy) ||
    typeof policy.allow_implicit_invocation !== "boolean"
  ) {
    findings.push(
      finding(
        "SKILL_CODEX_INTERFACE",
        `${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH} requires boolean policy.allow_implicit_invocation.`,
      ),
    );
  }
  return findings;
}

/**
 * Deterministically render one file from canonical `.agents/skills/<name>` into
 * `.claude/skills/<name>`. Non-Markdown files stay byte-identical; Markdown
 * files re-base relative links targeting sibling `.agents/**` files outside the
 * skill folder so every link resolves cleanly from `.claude/skills/<name>`
 * without symlinks.
 */
export function renderClaudeSkillMirrorFile({
  skillName,
  relativePath,
  bytes,
}) {
  if (!relativePath.endsWith(".md")) return bytes;
  const sourceDir = posix.dirname(
    `${GOVERNANCE_SKILL_ROOT}/${skillName}/${relativePath}`,
  );
  const mirrorDir = posix.dirname(
    `.claude/skills/${skillName}/${relativePath}`,
  );
  const skillRoot = `${GOVERNANCE_SKILL_ROOT}/${skillName}`;
  const skillPrefix = `${skillRoot}/`;
  const rewriteTarget = (rawTarget) => {
    if (/^(?:https?:|mailto:|#)/iu.test(rawTarget)) return rawTarget;
    const suffixAt = rawTarget.search(/[?#]/u);
    const pathPart = suffixAt >= 0 ? rawTarget.slice(0, suffixAt) : rawTarget;
    const suffix = suffixAt >= 0 ? rawTarget.slice(suffixAt) : "";
    if (!pathPart || pathPart.startsWith("/")) return rawTarget;
    const resolved = posix.normalize(posix.join(sourceDir, pathPart));
    if (
      (resolved !== ".agents" && !resolved.startsWith(".agents/")) ||
      resolved === skillRoot ||
      resolved.startsWith(skillPrefix)
    ) {
      return rawTarget;
    }
    return `${posix.relative(mirrorDir, resolved)}${suffix}`;
  };
  const rewriteOutsideInlineCode = (line) => {
    let out = "";
    let i = 0;
    while (i < line.length) {
      if (line[i] === "`") {
        let ticks = 0;
        while (i + ticks < line.length && line[i + ticks] === "`") ticks += 1;
        const delimiter = "`".repeat(ticks);
        const closeAt = line.indexOf(delimiter, i + ticks);
        if (closeAt >= 0) {
          out += line.slice(i, closeAt + ticks);
          i = closeAt + ticks;
          continue;
        }
        out += delimiter;
        i += ticks;
        continue;
      }
      const nextTick = line.indexOf("`", i);
      const segment = nextTick >= 0 ? line.slice(i, nextTick) : line.slice(i);
      out += segment.replace(
        /(\]\(\s*<?)([^)\s>]+)(>?[^)]*\))/gu,
        (_match, open, target, close) =>
          `${open}${rewriteTarget(target)}${close}`,
      );
      if (nextTick < 0) break;
      i = nextTick;
    }
    return out;
  };
  const text = bytes.toString("utf8");
  const lines = text.split("\n");
  let fence = null;
  const rendered = lines.map((line) => {
    if (fence) {
      const closeMatch = /^\s*(`{3,}|~{3,})\s*$/u.exec(line);
      if (
        closeMatch &&
        closeMatch[1][0] === fence.marker &&
        closeMatch[1].length >= fence.length
      ) {
        fence = null;
      }
      return line;
    }
    const openMatch = /^\s*(`{3,}|~{3,})(.*)$/u.exec(line);
    if (openMatch) {
      const marker = openMatch[1][0];
      const rest = openMatch[2];
      // A backtick fence info string cannot contain backticks (so ```foo``` is inline code).
      if (marker !== "`" || !rest.includes("`")) {
        fence = { marker, length: openMatch[1].length };
        return line;
      }
    }
    const withInline = rewriteOutsideInlineCode(line);
    return withInline.replace(
      /^(\s*\[[^\]]+\]:\s*<?)([^\s>]+)(>?.*)$/u,
      (_match, open, target, close) =>
        `${open}${rewriteTarget(target)}${close}`,
    );
  });
  return Buffer.from(rendered.join("\n"), "utf8");
}

/**
 * Render the expected `.claude/skills/<name>` file and directory map from canonical files.
 */
export function renderClaudeSkillMirrorTree({ skillName, canonicalTree }) {
  const files = new Map();
  for (const [relativePath, bytes] of canonicalTree.files.entries()) {
    files.set(
      relativePath,
      renderClaudeSkillMirrorFile({ skillName, relativePath, bytes }),
    );
  }
  return {
    files,
    directories: [...(canonicalTree.directories ?? [])],
    issues: [...canonicalTree.issues],
  };
}

/**
 * Collect regular files and subdirectories recursively under a Skill root as
 * relative POSIX paths. Rejects symbolic links and non-regular entries.
 */
export async function collectSkillDirectoryFiles(directory) {
  const files = new Map();
  const directories = [];
  const issues = [];
  const rootStat = await lstatIfPresent(directory);
  if (!rootStat || rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    issues.push("must be a real directory, not a symbolic link or file");
    return { files, directories, issues };
  }
  const walk = async (current, prefix) => {
    const entries = (await readdir(current, { withFileTypes: true })).sort(
      (a, b) => a.name.localeCompare(b.name),
    );
    for (const entry of entries) {
      const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
      const absolutePath = join(current, entry.name);
      const stat = await lstat(absolutePath);
      if (stat.isSymbolicLink()) {
        issues.push(`symbolic link forbidden at ${relativePath}`);
        continue;
      }
      if (stat.isDirectory()) {
        directories.push(relativePath);
        await walk(absolutePath, relativePath);
      } else if (stat.isFile()) {
        files.set(relativePath, await readFile(absolutePath));
      } else {
        issues.push(`non-regular entry forbidden at ${relativePath}`);
      }
    }
  };
  await walk(directory, "");
  return { files, directories, issues };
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
    const bundles = children.filter((child) =>
      GOVERNANCE_SKILL_BUNDLE_DIRECTORIES.includes(child.name),
    );
    const metadataEntry = children.find(
      (child) => child.name === GOVERNANCE_SKILL_METADATA_DIRECTORY,
    );
    const allowed = [
      GOVERNANCE_SKILL_FILENAME,
      ...(metadataEntry ? [GOVERNANCE_SKILL_METADATA_DIRECTORY] : []),
      ...bundles.map((child) => child.name),
    ];
    if (
      children.length !== allowed.length ||
      children.some((child) => !allowed.includes(child.name)) ||
      !children
        .find((child) => child.name === GOVERNANCE_SKILL_FILENAME)
        ?.isFile()
    ) {
      add(
        "SKILL_LAYOUT",
        skillPath,
        `Skill packages admit ${GOVERNANCE_SKILL_FILENAME}, ${GOVERNANCE_SKILL_METADATA_DIRECTORY}/${GOVERNANCE_SKILL_CODEX_INTERFACE_FILENAME}, and the bundled directories ${GOVERNANCE_SKILL_BUNDLE_DIRECTORIES.join(", ")}.`,
      );
      continue;
    }
    const codexInterfacePath = `${skillPath}/${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH}`;
    if (!metadataEntry?.isDirectory()) {
      add(
        "SKILL_CODEX_INTERFACE",
        codexInterfacePath,
        `Every Skill package must include ${GOVERNANCE_SKILL_CODEX_INTERFACE_PATH}.`,
      );
    } else {
      const metadataChildren = await readdir(
        join(root, entry.name, GOVERNANCE_SKILL_METADATA_DIRECTORY),
        { withFileTypes: true },
      );
      if (
        metadataChildren.length !== 1 ||
        metadataChildren[0].name !==
          GOVERNANCE_SKILL_CODEX_INTERFACE_FILENAME ||
        !metadataChildren[0].isFile()
      ) {
        add(
          "SKILL_CODEX_INTERFACE",
          `${skillPath}/${GOVERNANCE_SKILL_METADATA_DIRECTORY}`,
          `${GOVERNANCE_SKILL_METADATA_DIRECTORY}/ must contain only regular file ${GOVERNANCE_SKILL_CODEX_INTERFACE_FILENAME}.`,
        );
      } else {
        const yamlText = await readFile(
          join(repoRoot, codexInterfacePath),
          "utf8",
        );
        for (const item of validateCodexSkillInterface({
          text: yamlText,
          skillName: entry.name,
        })) {
          add(item.code, codexInterfacePath, item.message);
        }
      }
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
  }
  if (await lstatIfPresent(join(repoRoot, ".codex/skills"))) {
    add(
      "SKILL_REDUNDANT_CODEX_VIEW",
      ".codex/skills",
      "Codex must discover canonical Skills without a redundant provider view.",
    );
  }
  const claudeDirStat = await lstatIfPresent(join(repoRoot, ".claude"));
  const claudeRoot = join(repoRoot, ".claude/skills");
  const claudeSkillsStat = await lstatIfPresent(claudeRoot);
  if (
    !claudeDirStat?.isDirectory() ||
    claudeDirStat.isSymbolicLink() ||
    !claudeSkillsStat?.isDirectory() ||
    claudeSkillsStat.isSymbolicLink()
  ) {
    add(
      "SKILL_PROVIDER_LINK",
      ".claude/skills",
      "Claude Skills require a real directory containing per-Skill rendered mirror directories.",
    );
    return { findings, skillNames: skillNames.sort() };
  }
  const mirrors = await readdir(claudeRoot, { withFileTypes: true });
  for (const name of new Set([
    ...skillNames,
    ...mirrors.map((entry) => entry.name),
  ])) {
    const mirrorPath = ".claude/skills/" + name;
    const mirrorEntry = mirrors.find((entry) => entry.name === name);
    if (
      !skillNames.includes(name) ||
      !mirrorEntry ||
      mirrorEntry.isSymbolicLink() ||
      !mirrorEntry.isDirectory()
    ) {
      add(
        "SKILL_PROVIDER_LINK",
        mirrorPath,
        "Claude Skill membership must equal the canonical packages as rendered regular-file directories without symlinks.",
      );
      continue;
    }
    const canonicalTree = await collectSkillDirectoryFiles(join(root, name));
    const expectedTree = renderClaudeSkillMirrorTree({
      skillName: name,
      canonicalTree,
    });
    const mirrorTree = await collectSkillDirectoryFiles(
      join(repoRoot, mirrorPath),
    );
    if (expectedTree.issues.length > 0) {
      add(
        "SKILL_PROVIDER_LINK",
        `${GOVERNANCE_SKILL_ROOT}/${name}`,
        `Canonical Skill invalid: ${expectedTree.issues.join("; ")}.`,
      );
      continue;
    }
    if (mirrorTree.issues.length > 0) {
      add(
        "SKILL_PROVIDER_LINK",
        mirrorPath,
        `Claude Skill mirror invalid: ${mirrorTree.issues.join("; ")}.`,
      );
      continue;
    }
    const expectedDirs = expectedTree.directories ?? [];
    const mirrorDirs = mirrorTree.directories ?? [];
    const expectedKeys = [...expectedTree.files.keys()];
    const mirrorKeys = [...mirrorTree.files.keys()];
    const exactMatch =
      expectedDirs.length === mirrorDirs.length &&
      expectedDirs.every((dir, index) => dir === mirrorDirs[index]) &&
      expectedKeys.length === mirrorKeys.length &&
      expectedKeys.every(
        (key, index) =>
          key === mirrorKeys[index] &&
          expectedTree.files.get(key).equals(mirrorTree.files.get(key)),
      );
    if (!exactMatch) {
      add(
        "SKILL_PROVIDER_LINK",
        mirrorPath,
        "Claude Skill mirror must match rendered .agents/skills/" +
          name +
          " output exactly. Run scripts/setup/materialize-skill-provider-links.mjs --write.",
      );
    }
  }
  return { findings, skillNames: skillNames.sort() };
}
