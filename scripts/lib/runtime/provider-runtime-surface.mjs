import { statSync, readdirSync } from "node:fs";
import { lstat, readdir, realpath } from "node:fs/promises";
import { isAbsolute, join, posix, relative, sep } from "node:path";

export const PROVIDER_NAMES = Object.freeze(["claude", "codex", "antigravity"]);

const CODEX_WINDOWS_HOOK_BOOTSTRAP =
  "const k=m=>{if(process.argv[1]==='PermissionRequest'){console.log(JSON.stringify({hookSpecificOutput:{hookEventName:'PermissionRequest',decision:{behavior:'deny',message:m}}}));process.exit(0)}process.exit(process.argv[1]==='PreToolUse'?2:1)};import('node:fs').then(async f=>{const{dirname:u,join:j}=await import('node:path'),{spawnSync:s}=await import('node:child_process');let d=process.cwd(),p;for(;;){p=j(d,'.codex','hook-runner.mjs');if(f.existsSync(p))break;const n=u(d);if(n===d)k('Codex hook runner not found');d=n}const r=s(process.execPath,[p,process.argv[1],process.argv[2]],{stdio:'inherit'});if(r.status===null)k('Codex hook runner failed to start');process.exit(r.status)}).catch(()=>k('Codex hook bootstrap failed'))";

export function codexWindowsHookCommand(event, capability) {
  if (!/^[A-Za-z]+$/u.test(event) || !/^[a-z]+(?:-[a-z]+)*$/u.test(capability))
    throw new Error("Invalid Codex event or capability");
  return `node -e "${CODEX_WINDOWS_HOOK_BOOTSTRAP}" ${event} ${capability}`;
}

export const PROVIDER_ADAPTER_ROOTS = Object.freeze({
  claude: ".claude",
  codex: ".codex",
  // Antigravity discovers its workspace agents and hooks under the shared root.
  antigravity: ".agents",
});

export const PROVIDER_RUNTIME_MANIFEST_MEMBERS = Object.freeze({
  claude: Object.freeze([
    "CLAUDE.md",
    ".claude/CLAUDE.md",
    ".claude/provider.md",
    ".claude/settings.json",
  ]),
  codex: Object.freeze([
    "AGENTS.md",
    ".codex/README.md",
    ".codex/provider.md",
    ".codex/hooks.json",
    ".codex/hook-runner.mjs",
    ".codex/hook-runner.sh",
  ]),
  antigravity: Object.freeze([
    "AGENTS.md",
    ".agents/hooks.json",
    ".agents/rules/antigravity-workspace.md",
    "scripts/ops/antigravity-hook.mjs",
  ]),
});

export async function lstatIfPresent(absolutePath) {
  try {
    return await lstat(absolutePath);
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw error;
  }
}

export const FORBIDDEN_AGENT_DIRS = Object.freeze([
  ".agent",
  ".gemini",
  ".cursor",
  ".windsurf",
]);

export const FORBIDDEN_ROOT_DOCS_DIRS = Object.freeze([
  "docs/00.agent-governance",
  "docs/02.architecture",
]);

export const FORBIDDEN_AGENT_INSTRUCTION_FILES = Object.freeze([
  "GEMINI.md",
  "AGENTS.override.md",
  "CLAUDE.local.md",
  "CODEX.md",
]);

export const RETIRED_PROVIDER_SURFACES = Object.freeze([
  ...FORBIDDEN_ROOT_DOCS_DIRS,
  ...FORBIDDEN_AGENT_DIRS,
  ...FORBIDDEN_AGENT_INSTRUCTION_FILES,
]);

const FORBIDDEN_AGENT_DIR_SET = new Set(
  FORBIDDEN_AGENT_DIRS.map((name) => name.toLowerCase()),
);
const FORBIDDEN_INSTRUCTION_FILE_SET = new Set(
  FORBIDDEN_AGENT_INSTRUCTION_FILES.map((name) => name.toLowerCase()),
);
const FORBIDDEN_ROOT_DOCS_SET = new Set(
  FORBIDDEN_ROOT_DOCS_DIRS.map((name) => name.toLowerCase()),
);
const PHYSICAL_WALK_SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  ".next",
  "out",
  ".workspace",
  ".workspace-tmp",
  ".workspace-memory",
  ".workspace-sessions",
  ".worktrees",
  "coverage",
  "playwright-report",
  "test-results",
  "public",
]);

export function isForbiddenAgentSurface(relativePath) {
  if (typeof relativePath !== "string" || relativePath === "") return false;
  const canonical = relativePath
    .replaceAll("\\", "/")
    .replace(/^\.\//u, "")
    .replace(/\/+$/u, "")
    .toLowerCase();
  if (canonical === "") return false;
  for (const rootDir of FORBIDDEN_ROOT_DOCS_SET) {
    if (canonical === rootDir || canonical.startsWith(`${rootDir}/`)) {
      return true;
    }
  }
  const segments = canonical.split("/");
  return segments.some(
    (segment) =>
      FORBIDDEN_AGENT_DIR_SET.has(segment) ||
      FORBIDDEN_INSTRUCTION_FILE_SET.has(segment),
  );
}

export function findPhysicalForbiddenAgentSurfaces(repoRoot) {
  const hits = [];
  const walk = (absoluteDir, relativeDir) => {
    let entries;
    try {
      entries = readdirSync(absoluteDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const rel = relativeDir
        ? posix.join(relativeDir, entry.name)
        : entry.name;
      if (isForbiddenAgentSurface(rel)) {
        hits.push(rel);
        continue;
      }
      if (
        entry.isDirectory() &&
        !(
          relativeDir === "" &&
          PHYSICAL_WALK_SKIP_DIRS.has(entry.name.toLowerCase())
        ) &&
        !(entry.name === "node_modules" || entry.name === ".git")
      ) {
        walk(join(absoluteDir, entry.name), rel);
      }
    }
  };
  if (statSync(repoRoot, { throwIfNoEntry: false })?.isDirectory()) {
    walk(repoRoot, "");
  }
  return hits.sort();
}

export async function validateSharedAuthoritySurface({ repoRoot }) {
  const findings = [];
  const add = (code, path, message) => findings.push({ code, path, message });
  for (const retired of findPhysicalForbiddenAgentSurfaces(repoRoot)) {
    add(
      "RETIRED_PROVIDER_SURFACE",
      retired,
      "Retired authority must remain physically absent, including symbolic links.",
    );
  }
  const root = join(repoRoot, ".agents");
  if (!(await lstatIfPresent(root))?.isDirectory()) {
    add(
      "SHARED_AUTHORITY_ROOT",
      ".agents",
      "Shared authority must exist as a real directory.",
    );
    return findings;
  }
  const rootRealPath = await realpath(root);
  const expectedMembers = new Map([
    ["README.md", "file"],
    ["governance", "directory"],
    ["roles", "directory"],
    ["skills", "directory"],
    ["knowledge", "directory"],
    ["prompts", "directory"],
    ["evaluations", "directory"],
    // Antigravity native discovery: workspace hooks, role projections, and rules.
    ["hooks.json", "file"],
    ["agents", "directory"],
    ["rules", "directory"],
    // Shared-memory contract and this workspace's runtime profile (A04A, D16).
    ["config", "directory"],
  ]);
  const entries = await readdir(root, { withFileTypes: true });
  for (const [name, kind] of expectedMembers) {
    const entry = entries.find((candidate) => candidate.name === name);
    if (!(kind === "file" ? entry?.isFile() : entry?.isDirectory())) {
      add(
        "SHARED_AUTHORITY_LAYOUT",
        `.agents/${name}`,
        `Canonical member must be a real ${kind}.`,
      );
    }
  }
  for (const entry of entries) {
    if (!expectedMembers.has(entry.name)) {
      add(
        "SHARED_AUTHORITY_LAYOUT",
        `.agents/${entry.name}`,
        "Unexpected shared authority root member.",
      );
    }
  }
  const inspect = async (directory, relativeDirectory) => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const member = `${relativeDirectory}/${entry.name}`;
      const absolutePath = join(directory, entry.name);
      if (entry.isSymbolicLink() || (!entry.isDirectory() && !entry.isFile())) {
        add(
          "SHARED_AUTHORITY_CONTAINMENT",
          member,
          "Canonical authority rejects symbolic links and non-regular members.",
        );
        continue;
      }
      const relation = relative(rootRealPath, await realpath(absolutePath));
      if (
        relation === ".." ||
        relation.startsWith(`..${sep}`) ||
        isAbsolute(relation)
      ) {
        add(
          "SHARED_AUTHORITY_CONTAINMENT",
          member,
          "Canonical authority must remain within its real root.",
        );
      } else if (entry.isDirectory()) {
        await inspect(absolutePath, member);
      }
    }
  };
  await inspect(root, ".agents");
  return findings;
}
