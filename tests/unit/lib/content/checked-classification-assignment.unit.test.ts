import fs from "node:fs";
import crypto from "node:crypto";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { RouteNode } from "@/lib/posts";
import { projectPublicClassification } from "@/lib/content/public-classification";
import { loadClassificationDictionary } from "../../../../scripts/lib/content/classification-dictionary.mjs";
import { contentDigest } from "../../../../scripts/build/run-content-profile.mjs";
import { createCheckedAreaProjection } from "../../../../scripts/lib/content/checked-classification-assignment.mjs";

const DICTIONARY =
  "config/content/content-classification-dictionary.json";
const DISCLOSURE = "src/generated/knowledge-disclosure.json";
const selectedSource = "20_ZK/23_Permanent/qa-synthetic.md";
const selectedNode = {
  kind: "section",
  routePath: "/posts/entries/qa-synthetic/",
  segments: ["posts", "entries", "qa-synthetic"],
  bundleDir: "entries/qa-synthetic",
  lang: "ko",
  meta: {
    title: "Synthetic classified entry",
    date: "2026-10-23",
    draft: false,
    type: "content/topic",
    content_kind: "reference",
    content_subkind: "concept-reference",
    categories: ["security"],
    zk_sources: [selectedSource],
  },
  isIndex: true,
  isBranch: true,
  sourcePath: "entries/qa-synthetic/index.md",
  mediaBasePath: "/posts/entries/qa-synthetic/",
} as RouteNode;
const cleanupRoots: string[] = [];
const sha = (bytes: string | Buffer) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

function write(root: string, relative: string, bytes: string | Buffer) {
  const file = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
  return file;
}

function fixture({
  attestedSha,
  omitAttestation = false,
  duplicateAssignment = false,
  assignmentSource,
  migrated = false,
  contentFactSha,
  assignmentContainer,
}: {
  attestedSha?: string;
  omitAttestation?: boolean;
  duplicateAssignment?: boolean;
  assignmentSource?: string;
  migrated?: boolean;
  contentFactSha?: string;
  assignmentContainer?: "absent" | "null" | "object";
} = {}) {
  const source = assignmentSource ?? selectedSource;
  const original = loadClassificationDictionary();
  const securityArea = original.knowledge_areas.find(
    (area: { slug: string }) => area.slug === "security",
  );
  if (!securityArea) throw new Error("Missing public security Area vocabulary");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "checked-area-"));
  cleanupRoots.push(temp);
  const workspace = path.join(
    temp,
    ".profile-runs/production-qa",
  );
  const ownManifest = path.join(workspace, "manifest.json");
  const sourceHash = sha("synthetic Permanent bytes\n");
  const dictionary = structuredClone(original);
  delete dictionary.legacy_public_provenance;
  delete dictionary.active_content_provenance;
  delete dictionary.content_provenance_intents;
  const row = {
    existing_id: "20261023000001",
    source_path: source,
    observed_sha256: sourceHash,
    primary_area: securityArea.id,
    related_areas: [],
  };
  dictionary.document_assignments = duplicateAssignment ? [row, { ...row }] : [row];
  if (migrated || assignmentContainer === "absent")
    delete dictionary.document_assignments;
  if (assignmentContainer === "null") dictionary.document_assignments = null;
  if (assignmentContainer === "object") dictionary.document_assignments = {};
  const dictionaryBytes = `${JSON.stringify(dictionary, null, 2)}\n`;
  const publicBody = "---\ndraft: false\n---\nSynthetic public body\n";
  const disclosure = {
    sources: omitAttestation
      ? {}
      : { [source]: { stage: "evergreen", sha256: attestedSha ?? sourceHash } },
    historical: {},
    ...(migrated ? { byContent: { [`content/${selectedNode.sourcePath}`]: {
      contentSha256: contentFactSha ?? sha(publicBody), stage: "evergreen", sourceSha256: sourceHash,
      contributors: [{ stage: "evergreen", sha256: sourceHash }],
      assignment: { primary_area: securityArea.id, related_areas: [], views: ["security"] },
    } } } : {}),
  };
  if (migrated) disclosure.sources = {};
  const disclosureBytes = `${JSON.stringify(disclosure, null, 2)}\n`;
  write(workspace, DICTIONARY, dictionaryBytes);
  write(workspace, DISCLOSURE, disclosureBytes);
  write(workspace, "content/entries/synthetic/index.md", "---\ndraft: false\n---\n");
  if (migrated) {
    write(workspace, `content/${selectedNode.sourcePath}`, publicBody);
    write(workspace, "content/collections/public-area/_index.md", "---\ndraft: true\n---\nPublic Area\n");
  }
  const manifest = {
    profile: "production",
    sourceSha: "0".repeat(40),
    dirty: false,
    checks: [
      {
        name: "content-contracts",
        cwd: ".",
        exit: 0,
        contentHash: contentDigest(workspace),
      },
      {
        name: "classification-dictionary",
        originalSha256: sha("reviewed source dictionary"),
        copiedSha256: sha(dictionaryBytes),
      },
      {
        name: "knowledge-disclosure",
        sources: disclosure.sources,
        sha256: sha(disclosureBytes),
      },
    ],
    inputs: { [DICTIONARY]: sha(dictionaryBytes) },
    selected: { C: [], P: [] },
    outputs: { [DISCLOSURE]: sha(disclosureBytes) },
  };
  write(workspace, "manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
  return {
    workspace,
    ownManifest,
    node: {
      ...selectedNode,
      meta: {
        ...selectedNode.meta,
        zk_sources: migrated ? undefined : [source],
      },
    },
    dictionary: loadClassificationDictionary(workspace),
    options: {
      repoRoot: workspace,
      env: {
        NODE_ENV: "test" as const,
        BLOG_ENV: "production",
        CONTENT_PROFILE_MANIFEST: ownManifest,
      },
    },
  };
}

afterEach(() => {
  for (const root of cleanupRoots.splice(0)) {
    const resolved = path.resolve(root);
    if (
      path.dirname(resolved) !== path.resolve(os.tmpdir()) ||
      !path.basename(resolved).startsWith("checked-area-")
    )
      throw new Error("Unexpected QA cleanup root");
    fs.rmSync(resolved, { recursive: true, force: true });
  }
});

describe("checked public Area assignment in an isolated profile", () => {
  it("returns no assignment for a source-free collection after private assignments leave the copied dictionary", () => {
    const sample = fixture({ migrated: true });
    expect(Object.hasOwn(sample.dictionary, "document_assignments")).toBe(false);
    const project = createCheckedAreaProjection(sample.dictionary, sample.options);
    expect(project(undefined, "content/collections/public-area/_index.md")).toBeNull();
  });

  it("rejects missing copied assignments when a private source locator is supplied", () => {
    const sample = fixture({ assignmentContainer: "absent" });
    const project = createCheckedAreaProjection(sample.dictionary, sample.options);
    expect(() => project(selectedSource, `content/${selectedNode.sourcePath}`))
      .toThrow("copied classification assignments are malformed");
  });

  it("rejects present malformed copied assignments for a source-free collection", () => {
    for (const assignmentContainer of ["null", "object"] as const) {
      const sample = fixture({ migrated: true, assignmentContainer });
      const project = createCheckedAreaProjection(sample.dictionary, sample.options);
      expect(() => project(undefined, "content/collections/public-area/_index.md"))
        .toThrow("copied classification assignments are malformed");
    }
  });

  it("uses hash-bound content facts after private source fields and assignment paths leave the copied workspace", () => {
    const sample = fixture({ migrated: true });
    const result = projectPublicClassification(sample.node, sample.dictionary, sample.options);
    expect(result).toMatchObject({ primaryArea: "security", views: ["security"], completeness: "complete" });
    expect(JSON.stringify(sample.dictionary)).not.toContain(selectedSource);
    expect(() => {
      const stale = fixture({ migrated: true, contentFactSha: "0".repeat(64) });
      projectPublicClassification(stale.node, stale.dictionary, stale.options);
    }).toThrow(/content.*(?:hash|bytes)/i);
  });
  it("uses a matching private validation receipt without copying Permanent notes", () => {
    const sample = fixture();
    expect(fs.existsSync(path.join(sample.workspace, "20_ZK"))).toBe(false);
    const result = projectPublicClassification(sample.node, sample.dictionary, sample.options);
    expect(result).toMatchObject({
      primaryArea: "security",
      form: "reference",
      role: "content/topic",
      completeness: "complete",
    });
    expect(JSON.stringify(result)).not.toMatch(
      /zk_source|source_path|observed_sha256|20_ZK|Permanent/u,
    );
  });

  it("rejects a missing, foreign, or wrong-profile receipt", () => {
    const sample = fixture();
    const wrong = [
      { ...sample.options.env, CONTENT_PROFILE_MANIFEST: undefined },
      {
        ...sample.options.env,
        CONTENT_PROFILE_MANIFEST: path.join(sample.workspace, "foreign.json"),
      },
      { ...sample.options.env, BLOG_ENV: "development" },
    ];
    for (const env of wrong)
      expect(() =>
        projectPublicClassification(sample.node, sample.dictionary, {
          ...sample.options,
          env,
        }),
      ).toThrow();
  });

  it("rejects copied content, dictionary, or disclosure changed after validation", () => {
    for (const [relative, bytes] of [
      ["content/entries/synthetic/index.md", "changed content\n"],
      [DICTIONARY, "{}\n"],
      [DISCLOSURE, "{}\n"],
    ] as const) {
      const sample = fixture();
      write(sample.workspace, relative, bytes);
      expect(() =>
        projectPublicClassification(sample.node, sample.dictionary, sample.options),
      ).toThrow();
    }
  });

  it("rejects a missing or stale source attestation even with matching receipt hashes", () => {
    for (const options of [
      { omitAttestation: true },
      { attestedSha: "0".repeat(64) },
    ]) {
      const sample = fixture(options);
      expect(() =>
        projectPublicClassification(sample.node, sample.dictionary, sample.options),
      ).toThrow();
    }
  });

  it("rejects two matching copied assignment rows", () => {
    const sample = fixture({ duplicateAssignment: true });
    expect(() =>
      projectPublicClassification(sample.node, sample.dictionary, sample.options),
    ).toThrow("duplicate copied classification assignment");
  });

  it("rejects a matching noncanonical Permanent path after receipt validation", () => {
    const source = "20_ZK/23_Permanent/../moved.md";
    const sample = fixture({ assignmentSource: source });
    expect(sample.node.meta.zk_sources).toEqual([source]);
    expect(sample.dictionary.document_assignments[0].source_path).toBe(source);
    expect(
      JSON.parse(fs.readFileSync(path.join(sample.workspace, DISCLOSURE), "utf8"))
        .sources[source],
    ).toBeDefined();
    expect(() =>
      projectPublicClassification(sample.node, sample.dictionary, sample.options),
    ).toThrow("copied classification assignment lacks matching disclosure");
  });
});
