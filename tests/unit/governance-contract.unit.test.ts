import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { envelopeSections } from "../../scripts/lib/docs/common-document-contract.mjs";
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
    expect(tree.dropped).toEqual(["Purpose/Audience", "Responsibility"]);
    expect(tree.sections.tree).toEqual([
      { title: "Purpose", children: [{ title: "Trigger" }] },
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
    expect(scoped.dropped).toEqual(["Preflight", "Purpose/Boundaries"]);
    expect(scoped.sections.required).toEqual(["Boundaries", "Purpose"]);
  });
});
