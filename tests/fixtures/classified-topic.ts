import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import type { RouteNode } from "@/lib/posts";
import {
  CLASSIFICATION_DICTIONARY_REL,
  loadClassificationDictionary,
} from "../../scripts/lib/content/classification-dictionary.mjs";

/** Real checked files, independent of the author's current public corpus. */
export function classifiedTopicFixture(
  primaryArea = "sec",
  slug = "security",
  relatedAreas: string[] = [],
) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "classified-topic-"));
  const source = "20_ZK/23_Permanent/fixture.md";
  const body =
    "---\ntype: vault/zk/permanent\nstatus: active\nid: fixture\n---\nFixture note.\n";
  fs.mkdirSync(path.dirname(path.join(root, source)), { recursive: true });
  fs.writeFileSync(path.join(root, source), body);
  const dictionary = loadClassificationDictionary();
  delete dictionary.active_content_provenance;
  delete dictionary.content_provenance_intents;
  delete dictionary.legacy_public_provenance;
  // The public dictionary carries no assignments; this authored row has their shape.
  const seed = { existing_id: "zk-post-topic-fixture" };
  dictionary.document_assignments = [
    {
      ...seed,
      source_path: source,
      observed_sha256: createHash("sha256").update(body).digest("hex"),
      primary_area: primaryArea,
      related_areas: relatedAreas,
    },
  ];
  const rootSource = "20_ZK/23_Permanent/root-fixture.md";
  fs.writeFileSync(path.join(root, rootSource), body);
  dictionary.document_assignments.push({
    ...dictionary.document_assignments[0],
    source_path: rootSource,
    primary_area: "sf",
  });
  const dictionaryPath = path.join(root, CLASSIFICATION_DICTIONARY_REL);
  fs.mkdirSync(path.dirname(dictionaryPath), { recursive: true });
  fs.writeFileSync(dictionaryPath, JSON.stringify(dictionary));
  const entry: RouteNode = {
    kind: "section",
    routePath: "/posts/entries/fixture/",
    segments: ["posts", "entries", "fixture"],
    sourcePath: "entries/fixture/index.md",
    bundleDir: "entries/fixture",
    mediaBasePath: "/posts/entries/fixture/",
    lang: "ko",
    isIndex: true,
    isBranch: true,
    meta: {
      title: "Fixture topic",
      date: "2026-10-24",
      draft: false,
      type: "content/topic",
      content_kind: "reference",
      content_subkind: "concept-reference",
      categories: [slug],
      zk_sources: [source],
    },
  };
  const landing: RouteNode = {
    ...entry,
    routePath: "/posts/",
    segments: ["posts"],
    sourcePath: "collections/computer-science-engineering/_index.md",
    bundleDir: "collections/computer-science-engineering",
    meta: {
      ...entry.meta,
      content_subkind: "knowledge-area-index",
      categories: ["systems-fundamentals"],
      zk_sources: [rootSource],
    },
  };
  return {
    root,
    entry,
    landing,
    loadDictionary: () => loadClassificationDictionary(root),
    dispose: () => fs.rmSync(root, { recursive: true }),
  };
}
