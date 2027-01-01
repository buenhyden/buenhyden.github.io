import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  envelopeSections,
  validateCommonDocument,
} from "../../scripts/lib/docs/common-document-contract.mjs";
import { validateDocumentAgainstProfile } from "../../scripts/lib/docs/document-body-contract.mjs";
import { profileAt } from "../../scripts/lib/docs/package-form.mjs";
import { validateRoleCatalog } from "../../scripts/lib/runtime/agent-runtime-catalog.mjs";
import { codexWindowsHookCommand } from "../../scripts/lib/runtime/provider-runtime-surface.mjs";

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

  it("resolves Codex Windows hook runner from subdirectories and fails closed when absent", () => {
    const preCmd = codexWindowsHookCommand("PreToolUse", "pre-edit-authority");
    const permCmd = codexWindowsHookCommand(
      "PermissionRequest",
      "permission-authority",
    );
    const runShell = (command: string, cwd: string, input: string) =>
      spawnSync(command, {
        cwd,
        shell: true,
        input,
        encoding: "utf8",
        env: { ...process.env, CODEX_PROJECT_DIR: "" },
      });

    // From a nested working-root subdirectory (`docs/`), blocked shell call must exit 2.
    const blocked = runShell(
      preCmd,
      path.join(process.cwd(), "docs"),
      JSON.stringify({
        tool_name: "Bash",
        tool_input: { command: "git push origin main" },
      }),
    );
    expect(blocked.status).toBe(2);

    // Outside any repository checkout, PreToolUse must fail closed with exit 2.
    const missingPre = runShell(preCmd, tmpdir(), "{}");
    expect(missingPre.status).toBe(2);

    // Outside any repository checkout, PermissionRequest must emit structured deny JSON.
    const missingPerm = runShell(permCmd, tmpdir(), "{}");
    expect(JSON.parse(missingPerm.stdout)).toMatchObject({
      hookSpecificOutput: {
        hookEventName: "PermissionRequest",
        decision: { behavior: "deny" },
      },
    });
  });
});
