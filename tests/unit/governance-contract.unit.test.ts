import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  envelopeSections,
  validateCommonDocument,
} from "../../scripts/lib/docs/common-document-contract.mjs";
import { validateRoleCatalog } from "../../scripts/lib/runtime/agent-runtime-catalog.mjs";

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
});
