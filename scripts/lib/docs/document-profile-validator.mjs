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
import { validateDocumentAgainstProfile } from "./document-body-contract.mjs";
import { profileAt } from "./package-form.mjs";

function formatForPath(templatePath) {
  if (templatePath.endsWith(".md")) return "markdown";
  if (templatePath.endsWith(".toml")) return "toml";
  return null;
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
