/**
 * Governance ownership register (WORKSPACE-GOVERNANCE-OWNERSHIP 1.0.1): one
 * normative owner per rule, the machine value owner when one exists, and the
 * files that consume or project it. The register holds paths only. This check
 * applies the closed schema, then proves that each path stays inside the
 * workspace and exists, that a rule has one entry, that an anchor or value
 * pointer resolves, and that an active rule names at least one consumer. It
 * reads no policy text beyond headings.
 */
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { WEB_ROOT } from "../workspace/repository-layout.mjs";

export const GOVERNANCE_OWNERSHIP_PATH =
  "docs/99.templates/01.contracts/governance-ownership.json";
export const GOVERNANCE_OWNERSHIP_SCHEMA_PATH =
  "docs/99.templates/01.contracts/governance-ownership.schema.json";

const require = createRequire(path.resolve(WEB_ROOT, "package.json"));
const Ajv2020 = require("ajv/dist/2020").default;

let compiled;
function schemaValidator(repoRoot) {
  if (!compiled) {
    const schema = JSON.parse(
      readFileSync(
        path.join(repoRoot, GOVERNANCE_OWNERSHIP_SCHEMA_PATH),
        "utf8",
      ),
    );
    // The shared schema forbids anchor and pointer together with not/required, which
    // strictRequired flags; the schema stays byte-identical across workspaces.
    compiled = new Ajv2020({
      allErrors: true,
      strict: true,
      strictRequired: false,
    }).compile(schema);
  }
  return compiled;
}

function resolvePointer(document, pointer) {
  if (pointer === "") return true;
  let node = document;
  for (const raw of pointer.slice(1).split("/")) {
    const key = raw.replaceAll("~1", "/").replaceAll("~0", "~");
    if (node === null || typeof node !== "object" || !Object.hasOwn(node, key))
      return false;
    node = node[key];
  }
  return true;
}

// GitHub-style heading slug: lower case, punctuation dropped, spaces to hyphens.
const slug = (heading) =>
  heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s/gu, "-");

function markdownAnchors(text) {
  return new Set(
    [...text.matchAll(/^#{1,6}[ \t]+(.+?)[ \t]*#*[ \t]*$/gmu)].map(
      ([, heading]) => slug(heading),
    ),
  );
}

/** Real filesystem access, contained to the workspace root; injectable for tests. */
export function workspaceFiles(repoRoot) {
  const root = realpathSync.native(path.resolve(repoRoot));
  const inside = (relative) => {
    const real = realpathSync.native(path.join(root, relative));
    const back = path.relative(root, real);
    return back !== "" && !back.startsWith("..") && !path.isAbsolute(back);
  };
  return {
    // A path that exists but resolves outside the root through a link is "outside".
    state(relative) {
      if (!existsSync(path.join(root, relative))) return "missing";
      return inside(relative) ? "inside" : "outside";
    },
    read: (relative) => readFileSync(path.join(root, relative), "utf8"),
  };
}

/** Findings for a parsed register. */
export function governanceOwnershipFindings(
  register,
  { repoRoot = ".", files } = {},
) {
  const fsView = files ?? workspaceFiles(repoRoot);
  const findings = [];
  const add = (rule, message) =>
    findings.push({
      code: "GOV_OWNERSHIP",
      path: GOVERNANCE_OWNERSHIP_PATH,
      message: `${rule}: ${message}`,
    });
  const validate = schemaValidator(repoRoot);
  if (!validate(register)) {
    for (const error of validate.errors ?? [])
      add("schema", `${error.instancePath || "/"} ${error.message}`);
    return findings;
  }
  const checkSource = (rule, label, source) => {
    const state = fsView.state(source.path);
    if (state === "missing")
      return add(rule, `${label} does not exist: ${source.path}`);
    if (state === "outside")
      return add(
        rule,
        `${label} resolves outside the workspace: ${source.path}`,
      );
    if (
      source.anchor !== undefined &&
      !markdownAnchors(fsView.read(source.path)).has(source.anchor)
    )
      add(
        rule,
        `${label} anchor does not resolve: ${source.path}#${source.anchor}`,
      );
    if (source.pointer !== undefined) {
      let document;
      try {
        document = JSON.parse(fsView.read(source.path));
      } catch {
        return add(rule, `${label} is not JSON: ${source.path}`);
      }
      if (!resolvePointer(document, source.pointer))
        add(
          rule,
          `${label} pointer does not resolve: ${source.path}#${source.pointer}`,
        );
    }
  };
  const seen = new Set();
  for (const entry of register.entries) {
    const rule = entry.rule_id;
    if (seen.has(rule)) add(rule, "rule has more than one owner entry");
    seen.add(rule);
    checkSource(rule, "normative owner", entry.normative_owner);
    if (entry.value_owner) checkSource(rule, "value owner", entry.value_owner);
    for (const consumer of entry.consumers)
      checkSource(rule, "consumer", consumer);
    for (const projection of entry.projections) {
      checkSource(rule, "projection", projection);
      checkSource(rule, "projection source", projection.generated_from);
      if (projection.generator)
        checkSource(rule, "generator", { path: projection.generator });
    }
    if (entry.status === "active" && entry.consumers.length === 0)
      add(rule, "an active rule names at least one consumer");
  }
  return findings;
}

/** Findings for the tracked register; a missing register is itself a finding. */
export function trackedGovernanceOwnershipFindings({ repoRoot = "." } = {}) {
  const file = path.join(repoRoot, GOVERNANCE_OWNERSHIP_PATH);
  if (!existsSync(file))
    return [
      {
        code: "GOV_OWNERSHIP",
        path: GOVERNANCE_OWNERSHIP_PATH,
        message: "register: the governance ownership register is missing",
      },
    ];
  return governanceOwnershipFindings(JSON.parse(readFileSync(file, "utf8")), {
    repoRoot,
  });
}
