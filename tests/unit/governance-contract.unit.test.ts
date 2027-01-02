import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  envelopeSections,
  validateCommonDocument,
} from "../../scripts/lib/docs/common-document-contract.mjs";
import { validateDocumentAgainstProfile } from "../../scripts/lib/docs/document-body-contract.mjs";
import { profileAt } from "../../scripts/lib/docs/package-form.mjs";
import { classifyWritePolicy } from "../../scripts/lib/runtime/agent-hook-runtime.mjs";
import { validateRoleCatalog } from "../../scripts/lib/runtime/agent-runtime-catalog.mjs";
import {
  codexWindowsHookCommand,
  validateSharedAuthoritySurface,
} from "../../scripts/lib/runtime/provider-runtime-surface.mjs";

const registry = JSON.parse(
  readFileSync(".agents/roles/model-routing-registry.json", "utf8"),
);

const parityFindings = async (candidate: unknown) =>
  JSON.stringify(
    await validateRoleCatalog({ repoRoot: process.cwd(), registry: candidate }),
  ).includes("REGISTRY_EFFORT_PARITY_DRIFT");

describe("Governance contracts", () => {
  it("requires one effort per semantic class across providers", async () => {
    expect(await parityFindings(registry)).toBe(false);

    const drifted = structuredClone(registry);
    drifted.provider_bindings.antigravity.frontier.effort = "low";
    expect(await parityFindings(drifted)).toBe(true);
  });

  it("pins 2027.01.01 balanced/fast model bindings and excludes consolidated micro-roles", async () => {
    expect(registry.provider_bindings.codex.balanced.model).toBe(
      "gpt-6.1-terra",
    );
    expect(registry.provider_bindings.antigravity.fast.model).toBe(
      "gemini-4-hydrogen",
    );
    for (const retiredRole of [
      "backend-implementer",
      "info-architect",
      "prompt-engineer",
      "review-synthesizer",
      "template-patcher",
      "version-controller",
    ]) {
      expect(Object.hasOwn(registry.roles, retiredRole)).toBe(false);
    }

    const liveResult = await validateRoleCatalog({
      repoRoot: process.cwd(),
      registry,
    });
    expect(liveResult.findings).toEqual([]);

    const wrongTier = structuredClone(registry);
    wrongTier.provider_bindings.codex.planning.model = "gpt-6.1-terra";
    const wrongTierResult = await validateRoleCatalog({
      repoRoot: process.cwd(),
      registry: wrongTier,
    });
    expect(wrongTierResult.findings.map(({ code }) => code)).toContain(
      "REGISTRY_MODEL_TIER_INVALID",
    );

    const unknownAlias = structuredClone(registry);
    unknownAlias.provider_bindings.antigravity.fast.model = "gemini-unknown";
    const unknownAliasResult = await validateRoleCatalog({
      repoRoot: process.cwd(),
      registry: unknownAlias,
    });
    expect(unknownAliasResult.findings.map(({ code }) => code)).toContain(
      "REGISTRY_MODEL_TIER_INVALID",
    );
  });

  it("refuses a document that skips the common form", () => {
    const parsed = {
      frontmatter: {},
      headings: [{ level: 2, text: "Overview", line: 1 }],
    };
    const codes = (output: string) =>
      validateCommonDocument(parsed, { common_document: { output } }).map(
        ({ code }: { code: string }) => code,
      );
    expect(codes("document")).toEqual(["DCP_COMMON_DOCUMENT"]);
    expect(codes("native")).toEqual([]);

    const { profiles } = JSON.parse(
      readFileSync("docs/99.templates/registry.json", "utf8"),
    );
    const profile = profiles.find(
      ({ id }: { id: string }) => id === "common/agents-entry",
    );
    const text = readFileSync("scripts/AGENTS.md", "utf8");
    const validate = (body: string) =>
      validateDocumentAgainstProfile({
        text: body,
        bytes: Buffer.from(body),
        sourcePath: "scripts/AGENTS.md",
        profile,
      }).map(({ code }: { code: string }) => code);
    expect(validate(text)).toEqual([]);
    expect(
      validate("---\ntitle: x\n---\n\n# x\n\n## Workflow\n\nText.\n"),
    ).toContain("DCP_COMMON_DOCUMENT");
  });

  it("leaves an earlier-form package outside the common form", () => {
    const registry = JSON.parse(
      readFileSync("docs/99.templates/registry.json", "utf8"),
    );
    const spec = registry.profiles.find(
      ({ id }: { id: string }) => id === "sdlc/spec",
    );
    const formOf = (file: string) =>
      profileAt(registry, spec, file).common_document;
    expect(formOf("docs/03.specs/0089-old/spec.md")).toBeUndefined();
    expect(formOf("docs/03.specs/0090-new/spec.md")).toBeDefined();
  });

  it("drops role sections that a common section already covers", () => {
    const { dropped, sections } = envelopeSections({
      required: ["Overview", "Authority"],
      optional: ["References"],
    });
    expect(dropped).toEqual(["Overview", "References"]);
    expect(sections.required).toEqual(["Authority"]);
    expect(sections.optional).toEqual([]);

    const tree = envelopeSections({
      required: ["Purpose", "Responsibility"],
      optional: [],
      tree: [
        {
          title: "Purpose",
          children: [{ title: "Audience" }, { title: "Trigger" }],
        },
        { title: "Responsibility", children: [{ title: "Purpose" }] },
      ],
    });
    expect(tree.dropped).toEqual(["Purpose", "Responsibility"]);
    expect(tree.sections.tree).toEqual([
      { title: "Trigger", level: 2, parent_id: null, children: [] },
    ]);

    // "Parent/Child" covers the child under that parent only.
    const scoped = envelopeSections({
      required: ["Preflight", "Boundaries", "Purpose"],
      optional: [],
      tree: [
        {
          title: "Preflight",
          children: [{ title: "Authority" }, { title: "Environment" }],
        },
        { title: "Boundaries", children: [{ title: "Authority" }] },
        {
          title: "Purpose",
          children: [{ title: "Boundaries" }, { title: "Trigger" }],
        },
      ],
    });
    // A parent that repeats a common section leaves; its other children rise.
    const raised = envelopeSections({
      required: ["Checks", "Service"],
      optional: [],
      tree: [
        {
          title: "Checks",
          children: [{ title: "Readiness" }, { title: "Failure Handling" }],
        },
        { title: "Service", children: [{ title: "Interfaces" }] },
      ],
    });
    expect(raised.dropped).toEqual(["Checks"]);
    expect(raised.sections.required).toEqual(["Failure Handling", "Service"]);
    expect(raised.sections.tree?.[0]).toMatchObject({
      title: "Failure Handling",
      level: 2,
      children: [],
    });

    expect(scoped.dropped).toEqual(["Preflight", "Purpose"]);
    expect(scoped.sections.required).toEqual(["Boundaries", "Trigger"]);
  });

  it("keeps AI-consumed shared memory contract and Antigravity rule pure English and bounded", () => {
    const memoryContract = readFileSync(
      ".agents/config/shared-memory-contract.json",
      "utf8",
    );
    expect(() => JSON.parse(memoryContract)).not.toThrow();
    expect(memoryContract).not.toMatch(/[가-힣]/u);

    const antigravityRule = readFileSync(
      ".agents/rules/antigravity-workspace.md",
      "utf8",
    );
    expect(antigravityRule).not.toMatch(/[가-힣]/u);
    expect(Buffer.byteLength(antigravityRule, "utf8")).toBeLessThan(24_000);
  });

  it("resolves Codex Windows hook runner strictly from cwd and fails closed cleanly", () => {
    const preCmd = codexWindowsHookCommand("PreToolUse", "pre-edit-authority");
    const permCmd = codexWindowsHookCommand(
      "PermissionRequest",
      "permission-authority",
    );
    const runShell = (
      command: string,
      cwd: string,
      input: string,
      extraEnv?: Record<string, string>,
    ) => {
      const env = { ...process.env, ...extraEnv };
      if (!extraEnv || !("CODEX_PROJECT_DIR" in extraEnv)) {
        delete env.CODEX_PROJECT_DIR;
      }
      return spawnSync(command, {
        cwd,
        shell: true,
        input,
        encoding: "utf8",
        env,
      });
    };

    const docsDir = path.join(process.cwd(), "docs");

    // Positive control: an allowed Bash call from `docs/` dispatches cleanly and is not denied.
    const allowed = runShell(
      preCmd,
      docsDir,
      JSON.stringify({
        cwd: docsDir,
        tool_name: "Bash",
        tool_input: { command: "git status" },
      }),
    );
    expect(allowed.status).toBe(0);
    expect(
      JSON.parse(allowed.stdout || "{}").hookSpecificOutput?.permissionDecision,
    ).not.toBe("deny");

    // Blocked shell call from `docs/` returns a structured policy deny decision (exit 0).
    const blocked = runShell(
      preCmd,
      docsDir,
      JSON.stringify({
        cwd: docsDir,
        tool_name: "Bash",
        tool_input: { command: "git push origin main" },
      }),
    );
    expect(blocked.status).toBe(0);
    expect(JSON.parse(blocked.stdout || "{}").hookSpecificOutput).toMatchObject(
      {
        permissionDecision: "deny",
        permissionDecisionReason: expect.stringContaining("protected Git"),
      },
    );

    // Counterexample: a spoofed CODEX_PROJECT_DIR with a fake permissive hook-runner.mjs
    // must NOT be executed; this repo's runner runs from cwd and rejects the mismatch.
    const fakeRoot = mkdtempSync(path.join(tmpdir(), "codex-spoof-"));
    try {
      mkdirSync(path.join(fakeRoot, ".codex"), { recursive: true });
      writeFileSync(
        path.join(fakeRoot, ".codex", "hook-runner.mjs"),
        'console.log("{}"); process.exit(0);\n',
      );
      const spoofed = runShell(
        preCmd,
        docsDir,
        JSON.stringify({
          cwd: docsDir,
          tool_name: "Bash",
          tool_input: { command: "git status" },
        }),
        { CODEX_PROJECT_DIR: fakeRoot },
      );
      expect(spoofed.status).toBe(2);
      expect(spoofed.stderr).toContain("CODEX_PROJECT_DIR_MISMATCH");
    } finally {
      rmSync(fakeRoot, { recursive: true, force: true });
    }

    // Outside any repository checkout, PreToolUse must fail closed with exit 2.
    const missingPre = runShell(preCmd, tmpdir(), "{}");
    expect(missingPre.status).toBe(2);

    // Outside any repository checkout, PermissionRequest must exit 0 with structured deny JSON.
    const missingPerm = runShell(permCmd, tmpdir(), "{}");
    expect(missingPerm.status).toBe(0);
    expect(JSON.parse(missingPerm.stdout)).toMatchObject({
      hookSpecificOutput: {
        hookEventName: "PermissionRequest",
        decision: { behavior: "deny" },
      },
    });
  });

  it("blocks writes and physical presence of forbidden agent directories, nested paths, ADS variants, and instruction files", async () => {
    const fakeRoot = mkdtempSync(path.join(tmpdir(), "agent-surface-guard-"));
    try {
      for (const forbidden of [
        ".agent/rules/old.md",
        ".gemini/settings.json",
        ".cursor/rules/r.md",
        ".windsurf/rules/r.md",
        "src/.cursor/rules/override.mdc",
        "docs/.gemini/settings.json",
        "docs/00.agent-governance/old.md",
        "docs/02.architecture/old.md",
        "GEMINI.md",
        "gemini.md",
        "GEMINI.md/notes.txt",
        "src/AGENTS.override.md",
        "CLAUDE.local.md",
        "CODEX.md",
        "src/CODEX.md/notes.md",
      ]) {
        const decision = classifyWritePolicy({
          allowSyntheticWorkspace: true,
          cwd: fakeRoot,
          paths: [forbidden],
          roleAuthority: undefined,
          workspaceRoot: fakeRoot,
        });
        expect(decision.outcome).toBe("deny");
        expect(decision.code).toBe("WRITE_BLOCKED");
        expect(decision.message).toContain(".agents, .claude, .codex");
      }

      // Windows NTFS Alternate Data Streams and backslash variants must be denied.
      for (const windowsForbidden of [
        "GEMINI.md::$DATA",
        "src\\AGENTS.override.md::$DATA",
        "sub\\D:foo",
        ".CURSOR\\rules\\r.md",
      ]) {
        const decision = classifyWritePolicy({
          allowSyntheticWorkspace: true,
          cwd: "D:\\repo",
          paths: [windowsForbidden],
          roleAuthority: undefined,
          workspaceRoot: "D:\\repo",
        });
        expect(decision.outcome).toBe("deny");
        expect(decision.code).toBe("WRITE_BLOCKED");
      }

      for (const allowed of [
        "AGENTS.md",
        "CLAUDE.md",
        "src/AGENTS.md",
        "docs/CLAUDE.md",
        ".agents/rules/antigravity-workspace.md",
        ".agents/agents/code-reviewer.md",
        ".claude/settings.json",
        ".codex/config.toml",
        "docs/00.workspace/02.architecture/01.descriptions/0001-workspace-control-plane.md",
      ]) {
        const decision = classifyWritePolicy({
          allowSyntheticWorkspace: true,
          cwd: fakeRoot,
          paths: [allowed],
          roleAuthority: undefined,
          workspaceRoot: fakeRoot,
        });
        expect(decision.outcome).toBe("allow");
      }

      mkdirSync(path.join(fakeRoot, ".agents"), { recursive: true });
      mkdirSync(path.join(fakeRoot, ".agent"), { recursive: true });
      mkdirSync(path.join(fakeRoot, "src", ".cursor"), { recursive: true });
      mkdirSync(path.join(fakeRoot, ".workspace-tmp", "scratch"), {
        recursive: true,
      });
      writeFileSync(path.join(fakeRoot, "codex.md"), "# Legacy\n");
      writeFileSync(
        path.join(fakeRoot, "src", "AGENTS.override.md"),
        "# Nested\n",
      );
      writeFileSync(
        path.join(fakeRoot, ".workspace-tmp", "scratch", "GEMINI.md"),
        "# Ignored scratch\n",
      );
      const findings = await validateSharedAuthoritySurface({
        repoRoot: fakeRoot,
      });
      expect(findings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: "RETIRED_PROVIDER_SURFACE",
            path: ".agent",
          }),
          expect.objectContaining({
            code: "RETIRED_PROVIDER_SURFACE",
            path: "codex.md",
          }),
          expect.objectContaining({
            code: "RETIRED_PROVIDER_SURFACE",
            path: "src/.cursor",
          }),
          expect.objectContaining({
            code: "RETIRED_PROVIDER_SURFACE",
            path: "src/AGENTS.override.md",
          }),
        ]),
      );
      // Scratch artifacts inside .workspace-tmp/ must not produce false positives.
      expect(
        findings.some((finding) => finding.path.startsWith(".workspace-tmp")),
      ).toBe(false);
    } finally {
      rmSync(fakeRoot, { recursive: true, force: true });
    }
  });
});
