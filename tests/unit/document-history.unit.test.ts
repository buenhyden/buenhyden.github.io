import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HISTORY_OWNERS } from "../../scripts/lib/docs/history-citations.mjs";
import { referenceDirectionFindings } from "../../scripts/lib/docs/reference-direction.mjs";
import {
  retiredIdentityHolders,
  validateArtifactIdReuse,
} from "../../scripts/validation/validate-document-profiles.mjs";

describe("retired document numbers", () => {
  const retiredHolders = retiredIdentityHolders();

  it("reads every list that records retired documents", () => {
    for (const { file } of HISTORY_OWNERS)
      expect([...retiredHolders.values()]).toContain(file);
    expect(retiredHolders.get("SPEC-0014")).toBe("docs/03.specs/README.md");
    expect(retiredHolders.has("PROD-AD-0006")).toBe(true);
    expect(retiredHolders.has("PROD-ADR-0067")).toBe(true);
    expect(retiredHolders.has("RUN-0023")).toBe(true);
  });

  it("refuses a new document that takes a retired number", () => {
    const claim = (id: string) =>
      validateArtifactIdReuse({
        targets: [
          { path: "docs/x.md", text: `---\nartifact_id: ${id}\n---\n\n# x\n` },
        ],
        retiredHolders,
      }).map(({ code }: { code: string }) => code);
    expect(claim("SPEC-0014")).toEqual(["DCP_ARTIFACT_ID_REUSE"]);
    expect(claim("SPEC-9999")).toEqual([]);
  });
});

describe("links from durable documents", () => {
  const policy = "docs/00.workspace/03.process/x.md";

  it("refuses a link to a Stage 02 design and allows its index", () => {
    const codes = (target: string) =>
      referenceDirectionFindings(policy, `[x](${target})`).map(
        ({ code }: { code: string }) => code,
      );
    expect(codes("../../02.architecture/01.descriptions/0001-a.md")).toEqual([
      "DOC_REFERENCE_DIRECTION",
    ]);
    expect(codes("../../02.architecture/README.md")).toEqual([]);
  });

  it("knows no archive stage", () => {
    for (const file of ["reference-direction", "document-artifact-identity"])
      expect(
        readFileSync(`scripts/lib/docs/${file}.mjs`, "utf8"),
      ).not.toContain("98.archive");
  });
});
