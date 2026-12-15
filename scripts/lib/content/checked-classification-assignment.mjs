import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { assertSafeAssetPath } from "../../build/asset-copy-path.mjs";

import {
  areaProjection,
  CLASSIFICATION_DICTIONARY_REL,
  viewsForAreas,
} from "./classification-dictionary.mjs";
import { canonicalPermanentPath } from "./content-profile-materializer.mjs";
import { checkedBytes } from "./content-knowledge-disclosure.mjs";
import { REPO_ROOT } from "../workspace/repository-layout.mjs";
import {
  copiedWorkspaceRoot,
  wrapperValidatedHash,
} from "../../build/preflight.mjs";

const DISCLOSURE = "src/generated/knowledge-disclosure.json";
const SHA256 = /^[a-f0-9]{64}$/u;

/** Read only the authenticated producer's public facts, bound to current content bytes. */
export function readCheckedContentFacts(
  contentPath,
  { repoRoot = REPO_ROOT, disclosure } = {},
) {
  if (contentPath === undefined) return null;
  if (
    typeof contentPath !== "string" ||
    !/^content\/(?:entries|collections|pages)\/[^/]+\/[^/]+\.md$/u.test(
      contentPath,
    ) ||
    /[\\%?#\p{Cc}]/u.test(contentPath) ||
    contentPath.split("/").some((part) => part === "." || part === "..")
  )
    throw new Error("invalid content disclosure identity");
  if (disclosure === undefined) {
    const file = path.join(repoRoot, DISCLOSURE);
    if (!fs.existsSync(file)) return null;
    assertSafeAssetPath(file);
    disclosure = JSON.parse(
      checkedBytes(repoRoot, DISCLOSURE).toString("utf8"),
    );
  }
  const facts = disclosure.byContent?.[contentPath];
  if (!facts) return null;
  const file = path.join(repoRoot, contentPath);
  assertSafeAssetPath(file);
  if (
    !SHA256.test(facts.contentSha256) ||
    createHash("sha256")
      .update(checkedBytes(repoRoot, contentPath))
      .digest("hex") !== facts.contentSha256
  )
    throw new Error("content disclosure hash differs from current bytes");
  if (
    !["seedling", "growing", "evergreen"].includes(facts.stage) ||
    !SHA256.test(facts.sourceSha256)
  )
    throw new Error("invalid content disclosure facts");
  return facts;
}

/** Verify a whole copied profile once, then check only requested assignments. */
export function createCheckedAreaProjection(
  dictionary,
  { repoRoot = REPO_ROOT, env = process.env } = {},
) {
  const webRoot = repoRoot;
  const workspaceRoot = copiedWorkspaceRoot(webRoot);
  if (workspaceRoot === null)
    return (sourcePath, contentPath) => {
      const active = dictionary.active_content_provenance?.find(
        (row) => row.content_path === contentPath,
      );
      const facts = readCheckedContentFacts(contentPath, { repoRoot });
      if (
        active &&
        (!facts ||
          facts.contentSha256 !== active.content_sha256 ||
          facts.sourceSha256 !==
            active.sources.find(
              (source) => source.source_id === active.primary_source_id,
            )?.source_sha256)
      )
        throw new Error("active content lacks matching public disclosure");
      return active
        ? areaProjection(
            dictionary,
            active.sources.find(
              (source) => source.source_id === active.primary_source_id,
            ).source_path,
          )
        : areaProjection(dictionary, sourcePath);
    };
  if (wrapperValidatedHash(webRoot, env) === null)
    throw new Error("copied classification workspace has no valid receipt");

  const copiedDictionary = JSON.parse(
    fs.readFileSync(
      path.join(workspaceRoot, CLASSIFICATION_DICTIONARY_REL),
      "utf8",
    ),
  );
  if (JSON.stringify(dictionary) !== JSON.stringify(copiedDictionary))
    throw new Error("classification object differs from copied dictionary");
  const disclosure = JSON.parse(
    fs.readFileSync(path.join(workspaceRoot, DISCLOSURE), "utf8"),
  );
  if (
    !disclosure ||
    typeof disclosure.sources !== "object" ||
    disclosure.sources === null ||
    Array.isArray(disclosure.sources)
  )
    throw new Error("copied knowledge disclosure is malformed");

  return (sourcePath, contentPath) => {
    const facts = readCheckedContentFacts(contentPath, {
      repoRoot: workspaceRoot,
      disclosure,
    });
    if (facts) return facts.assignment;
    const rows = copiedDictionary.document_assignments;
    if (
      sourcePath === undefined &&
      !Object.hasOwn(copiedDictionary, "document_assignments")
    )
      return null;
    if (!Array.isArray(rows))
      throw new Error("copied classification assignments are malformed");
    const matches = rows.filter((row) => row?.source_path === sourcePath);
    if (matches.length > 1)
      throw new Error("duplicate copied classification assignment");
    if (!matches.length) return null;
    const row = matches[0];
    const attestation = disclosure.sources[sourcePath];
    if (
      !canonicalPermanentPath(sourcePath) ||
      !SHA256.test(row.observed_sha256) ||
      !SHA256.test(attestation?.sha256 ?? "") ||
      row.observed_sha256 !== attestation.sha256
    )
      throw new Error(
        "copied classification assignment lacks matching disclosure",
      );
    const related = row.related_areas ?? [];
    return {
      primary_area: row.primary_area,
      related_areas: related,
      views: viewsForAreas(copiedDictionary, [row.primary_area, ...related]),
    };
  };
}
