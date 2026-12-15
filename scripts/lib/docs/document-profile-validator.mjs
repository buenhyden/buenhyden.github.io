import {
  authorizesStructuredPrefixOpaqueTail,
  compareRepositoryPaths,
  compileProfileMatchers,
  pathWithinScopeRoots,
  resolveDocumentProfile,
} from "./document-contract-model.mjs";
import { resolveDocumentLanguage } from "./document-language.mjs";
import {
  immediateReadmeEntries,
  validateReadmeNavigation,
} from "./readme-navigation.mjs";
import { finding } from "./document-contract-primitives.mjs";
import { sortFindings } from "./document-finding-order.mjs";
import {
  extractGovernedMarkdown,
  parseMarkdownDocument,
} from "./governed-markdown-parsing.mjs";
import {
  validateDocument,
  validateDocumentAgainstProfile,
} from "./document-body-contract.mjs";
import { profileAt } from "./package-form.mjs";
import { validateCommonDocument } from "./common-document-contract.mjs";

export function validateTemplateAgainstProfile(input) {
  if (
    !input?.profile?.template ||
    input.sourcePath !== input.profile.template
  ) {
    return [
      finding(
        "DCP_TEMPLATE_PROFILE",
        input?.sourcePath ?? "",
        "Template-mode validation is restricted to the profile's physical template path.",
      ),
    ];
  }
  const findings = validateDocument(input, true);
  if (input.targetPath && input.profile.language) {
    try {
      resolveDocumentLanguage(input);
    } catch (error) {
      findings.push(
        finding("DCP_DOCUMENT_LANGUAGE", input.sourcePath, error.message),
      );
    }
  }
  return findings;
}

function templateProfileMarker(text) {
  return /<!--\s*Profile:\s*([^\s]+)\s*-->/u.exec(text)?.[1] ?? null;
}

function formatForPath(templatePath) {
  if (templatePath.endsWith(".md")) return "markdown";
  if (templatePath.endsWith(".yaml") || templatePath.endsWith(".yml"))
    return "yaml";
  if (templatePath.endsWith(".graphql")) return "graphql";
  if (templatePath.endsWith(".proto")) return "proto";
  if (templatePath.endsWith(".toml")) return "toml";
  return null;
}

function exactPathPattern(templatePath) {
  return `^${templatePath.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}$`;
}

function explicitClassificationBinding(templatePath, federatedRegistries) {
  const compiled = compileProfileMatchers(federatedRegistries);
  const resolution = resolveDocumentProfile(
    {
      path: templatePath,
      format: formatForPath(templatePath),
      frontmatter_type: null,
      readme_profile: null,
    },
    compiled,
  );
  const profile = resolution.profile;
  const exact = profile?.match?.path_regexes?.includes(
    exactPathPattern(templatePath),
  );
  return profile?.enforcement === "classification-only" && exact
    ? profile
    : null;
}

export function validatePhysicalTemplateAssets({
  registry,
  federatedRegistries = [registry],
  templatePaths,
  readText,
} = {}) {
  if (
    !registry ||
    !Array.isArray(federatedRegistries) ||
    !Array.isArray(templatePaths) ||
    typeof readText !== "function"
  ) {
    throw new TypeError(
      "validatePhysicalTemplateAssets requires registry, federatedRegistries, templatePaths, and readText",
    );
  }
  const findings = [];

  if (registry.activation_state === "active") {
    const canonicalByTemplate = Map.groupBy(
      registry.profiles.filter(
        ({ template, transition }) => template && !transition,
      ),
      ({ template }) => template,
    );
    for (const profile of registry.profiles) {
      const definition = profile.common_document?.definition;
      if (definition && definition !== profile.template)
        canonicalByTemplate.set(definition, [profile]);
    }
    for (const templatePath of [...templatePaths].sort()) {
      const text = readText(templatePath);
      const canonicalProfiles = canonicalByTemplate.get(templatePath) ?? [];
      if (canonicalProfiles.length === 0) {
        findings.push(
          finding(
            "DCP_TEMPLATE_UNBOUND",
            templatePath,
            "Physical template assets require one canonical profile binding.",
          ),
        );
        continue;
      }
      if (canonicalProfiles.length !== 1) {
        findings.push(
          finding(
            "DCP_TEMPLATE_PROFILE",
            templatePath,
            `Canonical template path must have one active profile; found ${canonicalProfiles.length}.`,
          ),
        );
        continue;
      }
      const [profile] = canonicalProfiles;
      if (
        profile.common_document?.definition === templatePath &&
        templatePath !== profile.template
      ) {
        findings.push(
          ...validateCommonDocument(
            {
              ...parseMarkdownDocument(text, templatePath),
              sourcePath: templatePath,
            },
            {
              ...profile,
              common_document: {
                ...profile.common_document,
                lifecycle_source: "lifecycle",
              },
            },
            { templateMode: true },
          ),
        );
        continue;
      }
      if (/Document-Profile:/u.test(text)) {
        findings.push(
          finding(
            "DCP_TEMPLATE_PROFILE",
            templatePath,
            "Registry binding is canonical; templates must not repeat Document-Profile markers.",
          ),
        );
        continue;
      }
      if (
        profile.enforcement === "semantic-enforced" &&
        profile.format === "markdown"
      ) {
        findings.push(
          ...validateTemplateAgainstProfile({
            text,
            sourcePath: templatePath,
            profile,
          }).map((item) => ({
            ...item,
            message: `[${profile.id}] ${item.message}`,
          })),
        );
      }
    }
    return sortFindings(findings);
  }

  const profilesByTemplate = new Map();
  for (const candidate of federatedRegistries) {
    for (const profile of candidate.profiles) {
      if (profile.enforcement !== "semantic-enforced" || !profile.template)
        continue;
      const profiles = profilesByTemplate.get(profile.template) ?? [];
      profiles.push(profile);
      profilesByTemplate.set(profile.template, profiles);
    }
  }

  for (const templatePath of [...templatePaths].sort()) {
    const text = readText(templatePath);
    const boundProfiles = (profilesByTemplate.get(templatePath) ?? []).sort(
      (left, right) => compareRepositoryPaths(left.id, right.id),
    );
    if (boundProfiles.length === 0) {
      const binding = explicitClassificationBinding(
        templatePath,
        federatedRegistries,
      );
      if (!binding) {
        findings.push(
          finding(
            "DCP_TEMPLATE_UNBOUND",
            templatePath,
            "Template asset requires an exact semantic template binding or exact classification profile in the federated registries.",
          ),
        );
        continue;
      }
      const topLines = text.split(/\r?\n/u).slice(0, 50);
      if (
        !topLines.some((line) =>
          /^\s*(?:#|\/\/|<!--)?\s*Target:\s*.+/u.test(line),
        )
      ) {
        findings.push(
          finding(
            "DCP_TEMPLATE_CLASSIFICATION",
            templatePath,
            `[${binding.id}] Classification-only template must preserve an explicit Target handoff.`,
          ),
        );
      }
      if (
        !text.includes(`template: ${templatePath}`) &&
        !text.includes(`x-template: ${templatePath}`)
      ) {
        findings.push(
          finding(
            "DCP_TEMPLATE_CLASSIFICATION",
            templatePath,
            `[${binding.id}] Classification-only template must preserve language-appropriate provenance.`,
          ),
        );
      }
      continue;
    }

    const marker = templateProfileMarker(text);
    if (!boundProfiles.some(({ id }) => id === marker)) {
      findings.push(
        finding(
          "DCP_TEMPLATE_PROFILE",
          templatePath,
          `Template must declare one registry-bound <!-- Profile: ... --> marker; bound profiles: ${boundProfiles.map(({ id }) => id).join(", ")}`,
        ),
      );
    }
    for (const profile of boundProfiles) {
      findings.push(
        ...validateTemplateAgainstProfile({
          text,
          sourcePath: templatePath,
          profile,
        }).map((item) => ({
          ...item,
          message: `[${profile.id}] ${item.message}`,
        })),
      );
    }
  }
  return sortFindings(findings);
}

export function validateLifecycleTransition({
  profile,
  sourceStatus,
  resultStatus,
} = {}) {
  const path = profile?.id ?? "profile";
  const statuses =
    profile?.lifecycle_model?.statuses ?? profile?.lifecycle?.allowed ?? [];
  const transitions =
    profile?.lifecycle_model?.transitions ??
    profile?.lifecycle?.transitions ??
    [];
  const validStatuses = new Set(statuses);
  const permitted = new Set(
    transitions.map(({ from, to }) => `${from}\0${to}`),
  );
  const valid =
    validStatuses.has(sourceStatus) &&
    validStatuses.has(resultStatus) &&
    (sourceStatus === resultStatus ||
      permitted.has(`${sourceStatus}\0${resultStatus}`));
  return valid
    ? []
    : [
        finding(
          "DCP_TRANSITION",
          path,
          `Lifecycle transition is not permitted: ${sourceStatus} -> ${resultStatus}`,
        ),
      ];
}

function evaluateProfileTargets({
  registry,
  federatedRegistries = [registry],
  targets,
  trackedEntries = targets?.map(({ path }) => path) ?? [],
} = {}) {
  if (!registry || !Array.isArray(targets)) {
    throw new TypeError("validateProfileTargets requires registry and targets");
  }
  if (!Array.isArray(federatedRegistries)) {
    throw new TypeError(
      "validateProfileTargets federatedRegistries must be an array",
    );
  }
  const authorizedMatchers = compileProfileMatchers(federatedRegistries);
  const compiledMatchers = compileProfileMatchers([registry]);
  compiledMatchers.formatIds = authorizedMatchers.formatIds;
  compiledMatchers.scopeRoots = authorizedMatchers.scopeRoots;

  const findings = [];
  const rows = [];
  const profilesByPath = new Map();
  const outcomes = new Map();
  for (const target of [...targets].sort((left, right) =>
    compareRepositoryPaths(left.path, right.path),
  )) {
    const rowStart = rows.length;
    const findingStart = findings.length;
    try {
      const inRegisteredScope = pathWithinScopeRoots(
        target.path,
        compiledMatchers.scopeRoots,
      );
      if (!inRegisteredScope) {
        findings.push(
          finding(
            "DCP_SCOPE_ROOT",
            target.path,
            "Tracked file is outside every registered scope root.",
          ),
        );
        continue;
      }
      const structuredProfile =
        compiledMatchers.profiles.find(
          ({ profile, path_regexes: pathRegexes }) =>
            authorizesStructuredPrefixOpaqueTail(profile) &&
            pathRegexes.some((regex) => regex.test(target.path)),
        )?.profile ?? null;
      const extracted =
        structuredProfile && Buffer.isBuffer(target.bytes)
          ? extractGovernedMarkdown({
              bytes: target.bytes,
              sourcePath: target.path,
              compiledMatchers,
            })
          : null;
      if (extracted?.findings.length > 0) {
        findings.push(...extracted.findings);
        continue;
      }
      const documentText = extracted ? extracted.text : (target.text ?? "");
      const parsed =
        target.parsed ?? parseMarkdownDocument(documentText, target.path);
      const resolutionInput = {
        // Derived from the path, not assumed. A hardcoded "markdown" here meant
        // a profile declaring any other format could never match a document,
        // however precise its path regex was.
        path: target.path,
        format: formatForPath(target.path) ?? "markdown",
        frontmatter_type: parsed.frontmatter.type ?? null,
        frontmatter_keys: parsed.frontmatterKeys,
        readme_profile: parsed.frontmatter.readme_profile ?? null,
      };
      const resolution = extracted
        ? { profile: extracted.profile, findings: [] }
        : resolveDocumentProfile(resolutionInput, compiledMatchers);
      if (resolution.findings.length > 0 || !resolution.profile) {
        findings.push(
          ...resolution.findings.map((item) => ({
            ...item,
            code: item.code.replace(/^DCCP_/, "DCP_"),
          })),
        );
        continue;
      }
      const targetFindings = validateDocumentAgainstProfile({
        text: documentText,
        bytes: target.bytes,
        sourcePath: target.path,
        // An open package created before the current form keeps its sections.
        profile: profileAt(registry, resolution.profile, target.path),
      });
      if (resolution.profile.language) {
        try {
          resolveDocumentLanguage({
            sourcePath: target.path,
            profile: resolution.profile,
          });
        } catch (error) {
          targetFindings.push(
            finding("DCP_LANGUAGE", target.path, error.message),
          );
        }
      }
      if (resolution.profile.navigation)
        targetFindings.push(
          ...validateReadmeNavigation({
            sourcePath: target.path,
            text: documentText,
            profile: resolution.profile,
            entries: immediateReadmeEntries(target.path, trackedEntries),
          }),
        );
      rows.push({
        path: target.path,
        profile_id: resolution.profile.id,
        enforcement: resolution.profile.enforcement,
        finding_count: targetFindings.length,
      });
      profilesByPath.set(target.path, resolution.profile);
      findings.push(...targetFindings);
      continue;
    } finally {
      outcomes.set(target, {
        rows: rows.slice(rowStart),
        findings: findings.slice(findingStart),
        profile:
          rows.length > rowStart ? profilesByPath.get(target.path) : null,
      });
    }
  }
  return {
    result: { rows, findings: sortFindings(findings), profilesByPath },
    outcomes,
  };
}

export function validateProfileTargets(input) {
  return evaluateProfileTargets(input).result;
}

// One context and one engine pass; projections retain input occurrences, not
// just paths, including failures which never produced a classification row.
export function validateProfileTargetGroups({ groups, ...context }) {
  if (!Array.isArray(groups) || groups.some((group) => !Array.isArray(group))) {
    throw new TypeError("profile target groups must be arrays");
  }
  const unique = [];
  const bySignature = new Map();
  const references = groups.map((targets) =>
    targets.map((target) => {
      const signature = JSON.stringify([
        target.path,
        Buffer.isBuffer(target.bytes)
          ? ["buffer", target.bytes.toString("base64")]
          : [typeof target.bytes, target.bytes],
        [typeof target.text, target.text],
        [typeof target.tracked, target.tracked],
      ]);
      if (!bySignature.has(signature)) {
        bySignature.set(signature, target);
        unique.push(target);
      }
      return bySignature.get(signature);
    }),
  );
  const { outcomes } = evaluateProfileTargets({ ...context, targets: unique });
  const results = references.map((targets) => {
    const rows = [];
    const findings = [];
    const profilesByPath = new Map();
    for (const target of [...targets].sort((left, right) =>
      compareRepositoryPaths(left.path, right.path),
    )) {
      const outcome = outcomes.get(target);
      rows.push(...outcome.rows);
      findings.push(...outcome.findings);
      if (outcome.profile) profilesByPath.set(target.path, outcome.profile);
    }
    return { rows, findings: sortFindings(findings), profilesByPath };
  });
  return { results, evaluatedTargetCount: unique.length };
}

/** Resolve existing Markdown through the current federated path contracts. */
export function resolveExistingDocumentProfile({
  registry,
  federatedRegistries = [registry],
  target,
} = {}) {
  if (
    !registry ||
    !Array.isArray(federatedRegistries) ||
    !target ||
    typeof target.path !== "string" ||
    typeof target.text !== "string"
  ) {
    throw new TypeError(
      "resolveExistingDocumentProfile requires registry, federatedRegistries, and one path/text target",
    );
  }

  const parsed = parseMarkdownDocument(target.text, target.path);
  return resolveDocumentProfile(
    {
      path: target.path,
      format: "markdown",
      frontmatter_type: parsed.frontmatter.type ?? null,
      frontmatter_keys: parsed.frontmatterKeys,
      readme_profile: parsed.frontmatter.readme_profile ?? null,
    },
    compileProfileMatchers(federatedRegistries),
  );
}
