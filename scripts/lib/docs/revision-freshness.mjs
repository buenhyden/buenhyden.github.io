/**
 * Revision metadata that the repository can derive for itself.
 *
 * `0003-documentation.md` states what these two keys mean: `updated` is when the
 * document last changed and `version` is which revision it is. It also states
 * that `updated` is read from Git rather than decided by an author, which makes
 * it derivable in the same sense as `type` and `layer`.
 *
 * The revision audit compares declared values with Git history. Required-key
 * validation belongs to the document-profile validator; these helpers do not
 * seed missing metadata or write documents.
 *
 * These functions decide values their caller has already read. They perform no
 * process work and no file access.
 */

import frontmatterSchema from "../../../docs/99.templates/01.contracts/document-frontmatter.schema.json" with { type: "json" };

const SEMANTIC_VERSION = new RegExp(
  frontmatterSchema.$defs.documentVersion.pattern,
  "u",
);

export function isSemanticVersion(value) {
  return typeof value === "string" && SEMANTIC_VERSION.test(value);
}

/**
 * Report a declared `updated` that is not the date the document last changed.
 *
 * A document missing either side is not audited: an absent key is the keyset
 * check's finding, and an absent change date means the path has no commit yet.
 *
 * @param {{path: string, declared: string | null, changedOn: string | null}[]} documents
 * @returns {{path: string, reason: string}[]} findings, in input order
 */
export function auditRevisionFreshness(documents) {
  const findings = [];
  for (const { path: candidate, declared, changedOn } of documents) {
    if (typeof declared !== "string" || typeof changedOn !== "string") continue;
    if (declared === changedOn) continue;
    const relation = declared < changedOn ? "behind" : "ahead of";
    findings.push({
      path: candidate,
      reason: `updated ${declared} is ${relation} the last content change on ${changedOn}`,
    });
  }
  return findings;
}

/** Days after its last change that an active operation document is listed for review. */
export const REVIEW_AGE_DAYS = 180;
const REVIEWED_OPERATIONS =
  /^docs\/05\.operations\/(?:01\.guides|03\.runbooks|02\.policies)\//u;

/**
 * List active guides, runbooks and operations policies whose last change is older than
 * `maxDays`, so a stale procedure does not stay current indefinitely. This is a review
 * signal, not a gate: the owner confirms the document with an edit or retires it.
 *
 * @param {{path: string, status?: string | null, changedOn: string | null}[]} documents
 * @param {{today: string, maxDays?: number}} options calendar dates as YYYY-MM-DD
 * @returns {{path: string, reason: string}[]}
 */
export function auditReviewAge(
  documents,
  { today, maxDays = REVIEW_AGE_DAYS },
) {
  const findings = [];
  for (const { path: candidate, status, changedOn } of documents) {
    if (!REVIEWED_OPERATIONS.test(candidate) || status !== "active") continue;
    if (typeof changedOn !== "string") continue;
    const days = Math.floor(
      (Date.parse(today) - Date.parse(changedOn)) / 86_400_000,
    );
    if (days > maxDays)
      findings.push({
        path: candidate,
        reason: `active since its last change on ${changedOn}, ${days} days ago; review it or retire it`,
      });
  }
  return findings;
}

/**
 * Order two semantic versions by each numeric field.
 *
 * String order puts `1.10.0` below `1.9.0`, which is the wrong answer for the
 * only question this module asks of a version.
 *
 * @returns {-1 | 0 | 1}
 */
export function compareSemanticVersions(left, right) {
  if (!isSemanticVersion(left) || !isSemanticVersion(right))
    throw new TypeError(
      "Version comparison requires two numeric document versions.",
    );
  const [leftParts, rightParts] = [left, right].map((value) =>
    value.split(".").map(BigInt),
  );
  for (const [index, leftField] of leftParts.entries()) {
    if (leftField !== rightParts[index])
      return leftField > rightParts[index] ? 1 : -1;
  }
  return 0;
}

/**
 * Report a version regression or an invalid authored revision step.
 *
 * `version` answers which revision a document is, and a later revision cannot
 * be an earlier number. Documentation Policy makes every content change at
 * least a patch revision, so a row marked `raise` (a staged change outside a
 * merge) must be higher. A merge may keep one parent's version, because its
 * content can combine revisions both parents already counted. For an authored
 * raise, a major step resets minor and patch and a minor step resets patch.
 *
 * A malformed value on either side is left alone, because `DCP_VALUE_FORMAT`
 * already owns the semver shape and two checks reporting one defect is noise.
 *
 * @param {{path: string, before: string | null, after: string | null, raise?: boolean}[]} documents
 * @returns {{path: string, reason: string}[]} findings, in input order
 */
export function auditVersionOrder(documents) {
  const findings = [];
  for (const { path: candidate, before, after, raise = false } of documents) {
    if (!isSemanticVersion(before) || !isSemanticVersion(after)) continue;
    const order = compareSemanticVersions(after, before);
    if (order > 0) {
      if (!raise) continue;
      const [previousMajor, previousMinor] = before.split(".");
      const [major, minor, patch] = after.split(".");
      if (major !== previousMajor && (minor !== "0" || patch !== "0")) {
        findings.push({
          path: candidate,
          reason: `major revision ${after} must reset minor and patch to zero`,
        });
      } else if (
        major === previousMajor &&
        minor !== previousMinor &&
        patch !== "0"
      ) {
        findings.push({
          path: candidate,
          reason: `minor revision ${after} must reset patch to zero`,
        });
      }
      continue;
    }
    if (order === 0 && !raise) continue;
    findings.push({
      path: candidate,
      reason:
        order < 0
          ? `version ${after} is lower than the recorded ${before}`
          : `version ${after} is unchanged for a content change; raise at least the patch`,
    });
  }
  return findings;
}
