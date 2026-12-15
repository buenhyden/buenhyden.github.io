import { lstat, readdir, realpath } from "node:fs/promises";
import { isAbsolute, join, relative, sep } from "node:path";
import { sanitizedGitEnv } from "../git/git-env.mjs";
import { parseCodexHookOutput } from "./codex-hook-output.mjs";

export const PROVIDER_NAMES = Object.freeze(["claude", "codex", "antigravity"]);

export function codexWindowsHookCommand(event, capability) {
  if (!/^[A-Za-z]+$/u.test(event) || !/^[a-z]+(?:-[a-z]+)*$/u.test(capability))
    throw new Error("Invalid Codex event or capability");
  const source = `import {execFileSync,spawnSync} from 'node:child_process';
import {realpathSync} from 'node:fs';
import path from 'node:path';
const env=(${sanitizedGitEnv.toString()})();
try {
const root=realpathSync.native(execFileSync('git',['rev-parse','--show-toplevel'],{env,encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:1500}).trim());
if(env.CODEX_PROJECT_DIR!==undefined&&realpathSync.native(env.CODEX_PROJECT_DIR)!==root)throw new Error('CODEX_PROJECT_DIR_MISMATCH');
const child=spawnSync(process.execPath,[path.join(root,'.codex/hook-runner.mjs'),'${event}','${capability}'],{env,stdio:['inherit','pipe','pipe'],timeout:12000,killSignal:'SIGKILL'});
if(child.error||child.status!==0)throw new Error('CODEX_HOOK_BOOTSTRAP_FAILURE');
const output=(${parseCodexHookOutput.toString()})('${event}',child.stdout);
process.stdout.write(JSON.stringify(output)+'\\n');
let code='CODEX_HOOK_OK';
try{const candidate=JSON.parse(child.stderr.toString('utf8').trim().split(/\\r?\\n/u)[0]).code;if(/^[A-Z][A-Z0-9_]{1,127}$/u.test(candidate))code=candidate;}catch{}
process.stderr.write(JSON.stringify({code,provider:'codex',event:'${event}',capability:'${capability}',redaction_status:'applied'})+'\\n');
} catch {
process.stderr.write(JSON.stringify({code:'CODEX_HOOK_BOOTSTRAP_FAILURE',provider:'codex',event:'${event}',capability:'${capability}',redaction_status:'applied'})+'\\n');
if('${event}'==='PermissionRequest')process.stdout.write(JSON.stringify({hookSpecificOutput:{hookEventName:'PermissionRequest',decision:{behavior:'deny',message:'Repository permission hook failed.'}}})+'\\n');
else process.exitCode='${event}'==='PreToolUse'?2:1;
}`;
  // Encoding keeps parent shells from expanding the trusted bootstrap's variables or quotes.
  return `node --input-type=module -e "await import('data:text/javascript;base64,${Buffer.from(source).toString("base64")}')"`;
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
    ".codex/hook-runner.mjs",
  ]),
  antigravity: Object.freeze([
    "AGENTS.md",
    ".agents/hooks.json",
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

export async function validateSharedAuthoritySurface({ repoRoot }) {
  const findings = [];
  const add = (code, path, message) => findings.push({ code, path, message });
  for (const retired of ["docs/00.agent-governance", ".gemini", "GEMINI.md"]) {
    if (await lstatIfPresent(join(repoRoot, retired))) {
      add(
        "RETIRED_PROVIDER_SURFACE",
        retired,
        "Retired authority must remain physically absent, including symbolic links.",
      );
    }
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
    // Antigravity native discovery: workspace hooks and role projections (Q13).
    ["hooks.json", "file"],
    ["agents", "directory"],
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
