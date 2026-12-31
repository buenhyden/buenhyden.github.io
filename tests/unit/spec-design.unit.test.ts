import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { expectedArtifactId } from "../../scripts/lib/docs/document-artifact-identity.mjs";
import { validateDocumentAgainstProfile } from "../../scripts/lib/docs/document-body-contract.mjs";
import { auditPackageCoherence } from "../../scripts/lib/docs/package-coherence.mjs";
import { derivePackageExecutionSummary } from "../../scripts/lib/docs/task-execution-state.mjs";

const registry = JSON.parse(
  readFileSync("docs/99.templates/registry.json", "utf8"),
);
const root = "docs/03.specs/0099-example";

type Options = { answer?: string; design?: string; task?: string };

const packageOf = ({ answer, design, task = "ready" }: Options) => ({
  path: root,
  spec: {
    path: `${root}/spec.md`,
    artifact_id: "S",
    status: "approved",
    text:
      answer === undefined ? "" : `##### Design\n\n${answer}\n\n#### Next\n`,
  },
  members: [
    ...(design
      ? [
          {
            path: `${root}/design.md`,
            artifact_id: "D",
            parent_ids: ["S"],
            status: design,
            text: "",
          },
        ]
      : []),
    {
      path: `${root}/plan.md`,
      artifact_id: "P",
      parent_ids: ["S"],
      status: "approved",
      text: "",
    },
    {
      path: `${root}/01.tasks/tsk-0001-example.md`,
      artifact_id: "T",
      parent_ids: ["P"],
      status: task,
      text: "",
    },
  ],
});

const reasons = (options: Options): string[] =>
  auditPackageCoherence([packageOf(options)], { registry }).map(
    ({ reason }: { reason: string }) => reason,
  );
const summary = (options: Options): string[] =>
  derivePackageExecutionSummary(packageOf(options), registry).findings.map(
    ({ reason }: { reason: string }) => reason,
  );

describe("the Design answer of a Spec", () => {
  it("accepts a link to the design, the ID of a shared design, or a reason", () => {
    expect(
      reasons({
        answer: "[Design](design.md), `DEC-0001`",
        design: "approved",
      }),
    ).toEqual([]);
    expect(reasons({ answer: "`SPEC-0098-DESIGN-0001`" })).toEqual([]);
    expect(reasons({ answer: "None: 경계가 바뀌지 않습니다." })).toEqual([]);
  });

  it("refuses an empty answer, a bare None and a design the Spec does not link", () => {
    const missing = expect.stringContaining("Design must link design.md");
    expect(reasons({ answer: "나중에 정합니다." })).toEqual([missing]);
    expect(reasons({ answer: "None:" })).toEqual([missing]);
    expect(reasons({ answer: "<!-- None: 안내 -->" })).toEqual([missing]);
    expect(
      reasons({ answer: "None: 필요 없습니다.", design: "approved" }),
    ).toEqual([expect.stringContaining("does not link its design.md")]);
  });

  it("is a required section of every Spec", () => {
    const { children } = registry.profiles.find(
      ({ id }: { id: string }) => id === "sdlc/spec",
    ).sections.tree[0];
    expect(
      children.find(({ title }: { title: string }) => title === "Design")
        ?.requiredness,
    ).toBe("required");
  });
});

describe("work on a design that is not approved", () => {
  it.each(["draft", "in-review"])(
    "refuses a started Task under %s",
    (design) => {
      const options = { answer: "[Design](design.md)", design };
      expect(reasons(options)).toEqual([
        `01.tasks/tsk-0001-example.md is ready while design.md is not approved (${design})`,
      ]);
      expect(summary(options)).toContain(
        "Task execution requires existing Spec, design and Plan approval",
      );
    },
  );

  it("accepts a stopped Task while the design is reviewed again", () => {
    const options = {
      answer: "[Design](design.md)",
      design: "in-review",
      task: "blocked",
    };
    expect(reasons(options)).toEqual([]);
    expect(summary(options)).toEqual([]);
  });
});

describe("the design template", () => {
  const profile = registry.profiles.find(
    ({ id }: { id: string }) => id === "sdlc/design",
  );

  it("belongs to one package and carries that package's number", () => {
    expect(profile.identity.derivation.package.artifact_template).toBe(
      "SPEC-{package}-DESIGN-0001",
    );
    expect(profile.lifecycle.allowed).toEqual(
      registry.profiles.find(({ id }: { id: string }) => id === "sdlc/plan")
        .lifecycle.allowed,
    );
  });

  it("has the sections the profile requires, in order", () => {
    const headings = [
      ...readFileSync(profile.template, "utf8").matchAll(/^#### (.+)$/gm),
    ].map(([, title]) => title);
    expect(headings).toEqual(profile.sections.required);
  });

  it("gives a valid document when it is filled, and not when a section is missing", () => {
    const sourcePath = `${root}/design.md`;
    const filled = readFileSync(profile.template, "utf8")
      .replaceAll("\r\n", "\n")
      .replace(/<!--[\s\S]*?-->\n*/g, "")
      .replaceAll("{{TITLE}}", "예시 설계")
      .replace("{{OWNER}}", "architect")
      .replace("{{ARTIFACT_ID}}", "SPEC-0099-DESIGN-0001")
      .replace("{{PARENT_ID}}", "SPEC-0099")
      .replace("{{SCOPE_SUBJECT}}", "workspace")
      .replace("{{SCOPE_LAYER}}", "workspace")
      .replace(/\{\{[A-Z_]+\}\}/g, "예시 문장입니다.");
    const findings = (text: string) =>
      validateDocumentAgainstProfile({ text, sourcePath, profile });
    expect(findings(filled)).toEqual([]);
    expect(
      findings(filled.replace("#### Structure\n\n예시 문장입니다.\n\n", "")),
    ).not.toEqual([]);
    expect(expectedArtifactId({ path: sourcePath, registry } as never)).toBe(
      "SPEC-0099-DESIGN-0001",
    );
  });
});
