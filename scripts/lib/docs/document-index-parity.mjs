import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectReadmeLinks } from "./readme-navigation.mjs";
import { loadDocumentRegistry } from "./document-registry.mjs";
import { packageValidation } from "../../validation/audit-package-coherence.mjs";

const repoRoot = path.resolve(fileURLToPath(import.meta.url), "../../../..");
const registry = JSON.parse(
  fs.readFileSync(
    path.join(repoRoot, "docs/99.templates/registry.json"),
    "utf8",
  ),
);
// A Stage README index row is `| Path | Purpose |`; Purpose holds the ID first and the
// status as its own part, the parts separated by ` — `. A status cell of an older table
// still matches.
const statusPattern =
  /(?:\||—)\s*(draft|review|in-review|approved|active|completed|blocked|cancelled|proposed|accepted|superseded|rejected|deprecated|retired|ready|in-progress|detected|investigating|open|mitigated|resolved)\s*(?:\||—)/iu;
const wikiTargetPattern = /\[\[([^\]#]+?\.md)(?:\\?\|[^\]]*)?\]\]/u;
const markdownTargetPattern = /(?<!!)\[[^\]]+\]\(([^)]+?\.md)\)/u;
const identifierPattern =
  /^\|\s*(?:(?<!!)\[[^\]]*\]\([^)]*\)\s*\|\s*)?((?:(?:WS|PROD)-)?(?:AD|ADR)-\d{4}|(?:REQ|GDE|POL|RUN)-\d{4})\s*(?:\||—)/u;
const specIdentifierPattern = /\bSPEC-(\d{4})\b/u;

function registrySections(profileId) {
  const profile = registry.profiles.find(({ id }) => id === profileId);
  if (!profile) throw new Error(`Missing Registry profile ${profileId}`);
  return Object.fromEntries(
    Object.entries(profile.lifecycle.index_sections).map(
      ([heading, states]) => [heading, new Set(states)],
    ),
  );
}

// Every decision and description here is a product one (the site).
export const ADR_SECTIONS = registrySections(
  "sdlc/product-architecture-decision",
);
export const ARCHITECTURE_DESCRIPTION_SECTIONS = registrySections(
  "sdlc/product-architecture-description",
);
export const REQUIREMENT_SECTIONS = registrySections("sdlc/requirement");
export const SPEC_SECTIONS = registrySections("sdlc/spec");
export const OPERATIONS_SECTIONS = registrySections("operation/guide");
const operationsFamilies = {
  guides: ["Guide", "GDE"],
  policies: ["Operations Policy", "POL"],
  runbooks: ["Runbook", "RUN"],
};

const normalizedLines = (source) => source.replace(/\r\n?/gu, "\n");

function readFrontmatter(document) {
  const source = normalizedLines(fs.readFileSync(document, "utf8"));
  if (!source.startsWith("---\n")) return {};
  const end = source.indexOf("\n---", 4);
  if (end < 0) return {};
  const values = {};
  for (const line of source.slice(4, end).split("\n")) {
    if (/^[ \t-]/u.test(line) || !line.includes(":")) continue;
    const separator = line.indexOf(":");
    values[line.slice(0, separator).trim()] = line
      .slice(separator + 1)
      .trim()
      .replace(/^["']|["']$/gu, "");
  }
  return values;
}

// An index group is the label line `<Group>:` under a Stage README's Current
// Items. It runs to the next index group label or the next H2 or H3.
function sectionLines(source, heading, canonicalHeadings) {
  const lines = normalizedLines(source).split("\n");
  let start = null;
  for (let index = 0; index < lines.length; index++) {
    const label = /^([^#|\-*>\s].*?):\s*$/u.exec(lines[index])?.[1];
    if (label === heading) {
      start = index + 1;
      continue;
    }
    if (
      start !== null &&
      (/^#{2,3}\s/u.test(lines[index]) || canonicalHeadings.has(label))
    ) {
      return lines.slice(start, index);
    }
  }
  return start === null ? [] : lines.slice(start);
}

function indexedRows(readme, heading, headings) {
  const rows = [];
  for (const line of sectionLines(
    fs.readFileSync(readme, "utf8"),
    heading,
    headings,
  )) {
    const status = statusPattern.exec(line);
    const target =
      wikiTargetPattern.exec(line) ?? markdownTargetPattern.exec(line);
    if (!status || !target) continue;
    rows.push({
      section: heading,
      identifier: identifierPattern.exec(line)?.[1] ?? null,
      name: path.basename(target[1]),
      status: status[1].toLowerCase(),
    });
  }
  return rows;
}

function present(candidate) {
  return fs.existsSync(candidate);
}

function architecturePrefixes(directory, basePrefix) {
  const normalized = path.resolve(directory).replace(/\\/gu, "/");
  if (
    basePrefix === "ADR" &&
    normalized.endsWith("/docs/00.workspace/02.architecture/02.decisions")
  )
    return ["ADR", "WS-ADR"];
  if (
    basePrefix === "AD" &&
    normalized.endsWith("/docs/00.workspace/02.architecture/01.descriptions")
  )
    return ["AD", "WS-AD"];
  if (
    basePrefix === "ADR" &&
    normalized.endsWith("/docs/02.architecture/02.decisions")
  )
    return ["ADR", "PROD-ADR"];
  if (
    basePrefix === "AD" &&
    normalized.endsWith("/docs/02.architecture/01.descriptions")
  )
    return ["AD", "PROD-AD"];
  return [basePrefix];
}

export function validateArchitectureIndex(
  directory,
  sectionStatuses,
  label,
  prefix = "AD",
) {
  const readme = path.join(directory, "README.md");
  if (!present(readme)) return [];
  const readmeSource = fs.readFileSync(readme, "utf8");
  const headings = new Set(Object.keys(sectionStatuses));
  const rows = Object.keys(sectionStatuses).flatMap((heading) =>
    indexedRows(readme, heading, headings),
  );
  const byName = new Map();
  const byId = new Map();
  const errors = [];
  for (const row of rows) {
    byName.set(row.name, [...(byName.get(row.name) ?? []), row]);
    if (row.identifier)
      byId.set(row.identifier, [...(byId.get(row.identifier) ?? []), row.name]);
    if (!present(path.join(directory, row.name)))
      errors.push(`${readme} lists missing ${label} ${row.name}`);
  }
  for (const [name, occurrences] of byName) {
    if (occurrences.length !== 1)
      errors.push(
        `${readme} lists ${name} ${occurrences.length} times across canonical sections`,
      );
  }
  for (const [identifier, names] of byId) {
    if (names.length !== 1)
      errors.push(
        `${readme} lists ${label} ID ${identifier} ${names.length} times`,
      );
  }
  const documents = fs
    .readdirSync(directory, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.endsWith(".md") &&
        !["README.md", "AGENTS.md", "CLAUDE.md"].includes(entry.name),
    )
    .map((entry) => entry.name)
    .sort();
  const documentStatuses = new Map(
    documents.map((name) => [
      name,
      readFrontmatter(path.join(directory, name)).status ?? "",
    ]),
  );
  for (const [heading, states] of Object.entries(sectionStatuses)) {
    const expected = documents.filter((name) =>
      states.has(documentStatuses.get(name)),
    );
    if (
      expected.length &&
      /\bno\b[^\n]*(?:documents|adrs|architecture descriptions|requirements|packages)\b/iu.test(
        sectionLines(readmeSource, heading, headings).join("\n"),
      )
    )
      errors.push(
        `${readme} has a false empty-state claim in ${heading} while proposed documents exist`,
      );
  }
  for (const name of documents) {
    const document = path.join(directory, name);
    const match = /^(\d{4})-[a-z0-9][a-z0-9-]*\.md$/u.exec(name);
    if (!match) {
      errors.push(`${document} filename must use <nnnn>-<slug>.md`);
      continue;
    }
    const prefixes = Array.isArray(prefix) ? prefix : [prefix];
    const expectedIds = prefixes.map((item) => `${item}-${match[1]}`);
    const metadata = readFrontmatter(document);
    const actualId = metadata.artifact_id ?? "";
    const identifier = expectedIds.includes(actualId)
      ? actualId
      : expectedIds[0];
    if (!expectedIds.includes(actualId))
      errors.push(
        `${document} artifact_id is ${actualId}, expected ${expectedIds.join(" or ")}`,
      );
    const status = metadata.status ?? "";
    const expectedSections = Object.entries(sectionStatuses)
      .filter(([, states]) => states.has(status))
      .map(([heading]) => heading);
    const occurrences = byName.get(name) ?? [];
    if (expectedSections.length > 1) {
      errors.push(
        `${label} status ${status} maps to multiple canonical sections`,
      );
      continue;
    }
    if (!expectedSections.length) {
      if (occurrences.length)
        errors.push(
          `${readme} lists non-authoritative ${label} ${name} with status ${status}`,
        );
      continue;
    }
    const expectedSection = expectedSections[0];
    if (!occurrences.length) {
      errors.push(
        `${readme} does not list ${status} ${label} ${name} in ${expectedSection}`,
      );
      continue;
    }
    if (occurrences.length !== 1) continue;
    const row = occurrences[0];
    if (row.section !== expectedSection)
      errors.push(
        `${readme} lists ${name} in ${row.section}, expected ${expectedSection}`,
      );
    if (row.identifier !== null && row.identifier !== identifier)
      errors.push(
        `${readme} lists ${name} as ${row.identifier}, but filename ID is ${identifier}`,
      );
    if (row.status !== status)
      errors.push(
        `${readme} lists ${name} as ${row.status}, but frontmatter is ${status}`,
      );
  }
  return errors;
}

export const validateAdrIndex = (directory) =>
  validateArchitectureIndex(
    directory,
    ADR_SECTIONS,
    "ADR",
    architecturePrefixes(directory, "ADR"),
  );
export const validateArchitectureDescriptionIndex = (directory) =>
  validateArchitectureIndex(
    directory,
    ARCHITECTURE_DESCRIPTION_SECTIONS,
    "Architecture Description",
    architecturePrefixes(directory, "AD"),
  );
export const validateRequirementIndex = (directory) =>
  validateArchitectureIndex(
    directory,
    REQUIREMENT_SECTIONS,
    "Requirement Package",
    "REQ",
  );
export function validateOperationsIndex(directory) {
  return Object.entries(operationsFamilies).flatMap(
    ([family, [label, prefix]]) =>
      validateArchitectureIndex(
        path.join(directory, family),
        OPERATIONS_SECTIONS,
        label,
        prefix,
      ),
  );
}

/** Composition supplies the result of the same package audit used by its other consumers. */
export function validateSpecIndex(
  directory,
  { waitingPackages, packageContext, observePackage } = {},
) {
  const readme = path.join(directory, "README.md");
  if (!present(readme)) return [];
  const readmeSource = fs.readFileSync(readme, "utf8");
  const headings = new Set(Object.keys(SPEC_SECTIONS));
  const errors = [];
  const packages = fs
    .readdirSync(directory, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        present(path.join(directory, entry.name, "spec.md")),
    )
    .map((entry) => entry.name)
    .sort();
  const needsWaiting = waitingPackages === undefined;
  if (packageContext !== undefined) {
    const valid =
      packageContext &&
      typeof packageContext === "object" &&
      !Array.isArray(packageContext) &&
      Object.keys(packageContext).sort().join() ===
        "execution,findings,waitingPackages" &&
      Array.isArray(packageContext.waitingPackages) &&
      packageContext.waitingPackages.every(
        (item) => typeof item === "string",
      ) &&
      Array.isArray(packageContext.findings) &&
      packageContext.findings.every(
        (item) =>
          item &&
          typeof item === "object" &&
          !Array.isArray(item) &&
          typeof item.path === "string" &&
          typeof item.reason === "string",
      ) &&
      packageContext.execution &&
      typeof packageContext.execution === "object" &&
      !Array.isArray(packageContext.execution) &&
      Object.entries(packageContext.execution).every(
        ([key, value]) =>
          typeof key === "string" &&
          typeof value === "string" &&
          value.length > 0,
      );
    if (!valid || !needsWaiting)
      return [`${readme} invalid composition package context`];
  }
  let observation;
  try {
    observation =
      observePackage?.() ??
      (() => {
        const links = collectReadmeLinks({
          sourcePath: "docs/03.specs/README.md",
          text: readmeSource,
        });
        if (!needsWaiting || packageContext !== undefined) return links;
        const root = path.resolve(directory, "../..");
        const audit = packageValidation(root, {
          registry: loadDocumentRegistry({ repoRoot: root }),
        });
        return {
          ...links,
          waitingPackages: [...audit.waitingPackages],
          waitingFindings: audit.findings,
          execution: Object.fromEntries(
            (audit.execution ?? []).map((item) => [item.package, item.state]),
          ),
        };
      })();
  } catch (error) {
    return [`${readme} could not parse package navigation: ${error.message}`];
  }
  errors.push(
    ...observation.findings.map((item) => `${readme}: ${item.message}`),
  );
  const receipts =
    packageContext === undefined
      ? observation
      : {
          ...observation,
          waitingPackages: packageContext.waitingPackages,
          waitingFindings: packageContext.findings,
          execution: packageContext.execution,
        };
  const waiting = new Set(waitingPackages ?? receipts.waitingPackages ?? []);
  const execution = receipts.execution ?? {};
  if (needsWaiting) {
    if (!execution || typeof execution !== "object" || Array.isArray(execution))
      return [...errors, `${readme} missing computed Task execution summaries`];
    for (const name of packages) {
      const key = `docs/03.specs/${name}`;
      if (typeof execution[key] !== "string" || !execution[key])
        errors.push(
          `${readme} missing computed Task execution summary: ${key}`,
        );
    }
    if (errors.length) return errors;
  }
  // Derived progress of an approved package is listed with its approval.
  const derivedHome = (status) =>
    ["in-progress", "blocked"].includes(status) &&
    !Object.values(SPEC_SECTIONS).some((states) => states.has(status))
      ? "approved"
      : status;
  const packageStatus = (name) =>
    needsWaiting
      ? execution[`docs/03.specs/${name}`]
      : (readFrontmatter(path.join(directory, name, "spec.md")).status ?? "");
  errors.push(
    ...(receipts.waitingFindings ?? []).map(
      (item) => `${readme}: waiting eligibility: ${item.reason}`,
    ),
  );
  const rows = new Map();
  for (const receipt of receipts.links) {
    if (!receipt.navigation || !SPEC_SECTIONS[receipt.section]) continue;
    const prefix = "docs/03.specs/";
    if (!receipt.target.startsWith(prefix)) continue;
    const target = receipt.target.slice(prefix.length);
    const parts = target.split("/").filter(Boolean);
    if (!parts.length || !/^\d{4}-/u.test(parts[0])) continue;
    const name = parts[0];
    const childReadme = path.join(directory, name, "README.md");
    const isReadme =
      parts.length === 2 &&
      (parts[1] === "README.md" ||
        (receipt.kind === "wiki" && parts[1] === "README")) &&
      present(childReadme) &&
      fs.statSync(childReadme).isFile() &&
      !fs.lstatSync(childReadme).isSymbolicLink();
    if (parts.length !== 1 && !isReadme) {
      errors.push(`${readme} must link a direct package entry, not ${target}`);
      continue;
    }
    const statuses = receipt.cells.filter((cell) =>
      statusPattern.test(`| ${cell} |`),
    );
    const id = specIdentifierPattern.exec(receipt.cells.join(" "));
    rows.set(name, [
      ...(rows.get(name) ?? []),
      {
        section: receipt.section,
        identifier: id ? `SPEC-${id[1]}` : null,
        name,
        status: statuses.length ? statuses.at(-1).toLowerCase() : "",
      },
    ]);
  }
  const packageNames = new Set(packages);
  for (const [name, occurrences] of rows) {
    if (!packageNames.has(name))
      errors.push(`${readme} lists missing Spec Package ${name}`);
    else if (occurrences.length !== 1)
      errors.push(`${readme} lists ${name} ${occurrences.length} times`);
  }
  for (const [heading, states] of Object.entries(SPEC_SECTIONS)) {
    const expected = packages.filter((name) =>
      heading === "Completed Packages Awaiting Retirement"
        ? waiting.has(`docs/03.specs/${name}`)
        : states.has(derivedHome(packageStatus(name))) &&
          !waiting.has(`docs/03.specs/${name}`),
    );
    if (
      expected.length &&
      /\bno\b[^\n]*(?:package|packages)\b/iu.test(
        sectionLines(readmeSource, heading, headings).join("\n"),
      )
    )
      errors.push(`${readme} has a false empty-state claim in ${heading}`);
  }
  for (const name of packages) {
    const entry = path.join(directory, name);
    const match = /^(\d{4})-[a-z0-9][a-z0-9-]*$/u.exec(name);
    if (!match) {
      errors.push(`${entry} package name must use <nnnn>-<slug>`);
      continue;
    }
    const identifier = `SPEC-${match[1]}`;
    const metadata = readFrontmatter(path.join(entry, "spec.md"));
    if (metadata.artifact_id !== identifier)
      errors.push(
        `${path.join(entry, "spec.md")} artifact_id is ${metadata.artifact_id ?? ""}, expected ${identifier}`,
      );
    const status = packageStatus(name);
    const occurrences = rows.get(name) ?? [];
    let sections = Object.entries(SPEC_SECTIONS)
      .filter(([, states]) => states.has(derivedHome(status)))
      .map(([heading]) => heading);
    if (waiting.has(`docs/03.specs/${name}`)) {
      if (
        status !== (Object.keys(execution).length ? "completed" : "approved")
      ) {
        errors.push(`${readme} waiting package ${name} needs valid approval`);
        continue;
      }
      sections = ["Completed Packages Awaiting Retirement"];
    }
    if (status === "completed" && !waiting.has(`docs/03.specs/${name}`)) {
      errors.push(
        `${readme} completed package ${name} lacks verified waiting eligibility`,
      );
      continue;
    }
    if (!sections.length) {
      if (occurrences.length)
        errors.push(
          `${readme} lists non-authoritative Spec Package ${name} with status ${status}`,
        );
      continue;
    }
    if (!occurrences.length) {
      errors.push(
        `${readme} does not list ${status} Spec Package ${name} in ${sections[0]}`,
      );
      continue;
    }
    const row = occurrences[0];
    if (row.section !== sections[0])
      errors.push(
        `${readme} lists ${name} in ${row.section}, expected ${sections[0]}`,
      );
    if (row.status && row.status !== status)
      errors.push(
        `${readme} lists ${name} as ${row.status}, but frontmatter is ${status}`,
      );
    if (row.identifier !== null && row.identifier !== identifier)
      errors.push(
        `${readme} lists ${name} as ${row.identifier}, but package ID is ${identifier}`,
      );
  }
  return errors;
}

export function main(argv, { packageContext } = {}) {
  const options = new Map([
    ["--adr-directory", validateAdrIndex],
    [
      "--architecture-description-directory",
      validateArchitectureDescriptionIndex,
    ],
    ["--requirement-directory", validateRequirementIndex],
    ["--spec-directory", validateSpecIndex],
    ["--operations-directory", validateOperationsIndex],
  ]);
  if (
    !Array.isArray(argv) ||
    argv.length !== 2 ||
    !options.has(argv[0]) ||
    !argv[1] ||
    argv[1].startsWith("--")
  ) {
    process.stderr.write(
      `Usage: node validate-document-index-parity.mjs (${[...options.keys()].join("|")}) <directory>\n`,
    );
    return 2;
  }
  const errors =
    packageContext !== undefined && argv[0] !== "--spec-directory"
      ? ["Composition package context is restricted to the Spec index"]
      : argv[0] === "--spec-directory"
        ? validateSpecIndex(path.resolve(argv[1]), { packageContext })
        : options.get(argv[0])(path.resolve(argv[1]));
  process.stdout.write(`${JSON.stringify({ errors }, null, 2)}\n`);
  return errors.length ? 1 : 0;
}
