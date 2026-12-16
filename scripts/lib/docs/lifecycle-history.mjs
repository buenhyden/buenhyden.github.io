/**
 * Lifecycle transition history audit.
 *
 * The registry declares a lifecycle graph per profile, and
 * `validateLifecycleTransition` decides one step against one graph. Nothing
 * applied either to a document: the graphs were declared and unit-tested while
 * every document reached its state unchecked. This module closes that gap by
 * deciding a whole recorded history, so a step a graph forbids is a finding
 * wherever it was taken.
 *
 * It performs no process work. The caller reads the status a document carried
 * at each commit and supplies the readings, the same way `issuedOrdinals` takes
 * a git log its caller produced.
 */

/**
 * Pair each staged path with the path its history is recorded under.
 *
 * A terminal document relocates, which reaches the index as a
 * rename. Read by its new path alone, a relocated body has no blob at `HEAD`
 * and so reads as a document created at a terminal status -- the one entry
 * that is forbidden. A move continues a history rather than starting one, and
 * the old path is where that history is.
 *
 * The caller supplies the fields of `git diff --name-status -z`: a status,
 * then one path, except a rename, which carries two. Nothing else in a
 * NUL-separated stream marks the difference, so the status field is what keeps
 * the two apart.
 *
 * @param {string[]} fields non-empty fields, in stream order
 * @returns {{path: string, headPath: string}[]}
 */
export function pairStagedPathsWithHistory(fields) {
  const paths = [];
  for (let index = 0; index < fields.length; index += 1) {
    if (fields[index].startsWith("R")) {
      paths.push({ path: fields[index + 2], headPath: fields[index + 1] });
      index += 2;
    } else {
      paths.push({ path: fields[index + 1], headPath: fields[index + 1] });
      index += 1;
    }
  }
  return paths;
}

/**
 * Pair each commit in a followed log with the path the document had then.
 *
 * `git log --follow --name-only` rewrites the path per commit, which is the
 * only way to read a relocated document at every revision: without it the
 * history begins at the move, and the entry rule gets applied to a
 * body that has been in the tree for months.
 *
 * The caller supplies the output of `--format=%x00%H` with `--name-only` or
 * `--name-status`, so a record is a commit followed by the paths it touched.
 * The last path in a record is the document's name at that commit. With
 * `--name-status`, a rename also carries `from`, the name before that commit.
 *
 * @param {string} output the log output, NUL-delimited per commit
 * @returns {{commit: string, path: string, from?: string}[]} oldest first
 */
export function parseFollowedRevisions(output) {
  const revisions = [];
  for (const record of String(output ?? "").split("\0")) {
    const lines = record
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "");
    const [commit, ...entries] = lines;
    if (!commit || entries.length === 0) continue;
    // A `--name-status` entry is tab-separated; a rename or copy also names the
    // path it came from, which is where the document was before this commit.
    const fields = entries.at(-1).split("	");
    const status = fields.length > 1 ? fields[0] : "";
    const revision = { commit, path: fields.at(-1) };
    if (/^R/u.test(status) && fields.length === 3) revision.from = fields[1];
    revisions.push(revision);
    // A copy leaves its source in place, so the document begins at this commit.
    // The older records `--follow` returns belong to the source, not to it.
    if (/^C/u.test(status)) break;
  }
  return revisions.reverse();
}

/**
 * Collapse a per-commit status reading into the sequence of distinct states.
 *
 * A document is read once per commit that touched it, so most readings repeat
 * the previous state. Only a change of state is a transition. A commit with no
 * readable status contributes nothing: the document did not exist yet, or the
 * commit rewrote the frontmatter without a status key.
 *
 * @param {(string | null | undefined)[]} readings oldest-first, one per commit
 * @returns {string[]} distinct consecutive states, oldest first
 */
export function collapseStatusReadings(readings) {
  const sequence = [];
  for (const reading of readings) {
    if (typeof reading !== "string" || reading === "") continue;
    if (sequence.at(-1) === reading) continue;
    sequence.push(reading);
  }
  return sequence;
}

/**
 * Report states and steps a profile's declared lifecycle does not permit.
 *
 * A state absent from `allowed` is reported wherever it appears, including the
 * state a document was born in. A step between two states is reported when the
 * graph carries no edge for it. Both can fire for one document, because a
 * forbidden state also makes every step touching it unreachable.
 *
 * A history marked `created` is one whose first reading is the state the
 * document was born in, and that state is decided by `entry` rather than by the
 * graph's shape. The two are separate because a profile can admit both a
 * circulated draft and a document authored complete, and reading the entry off
 * the edges yields exactly one answer for a question that has two.
 *
 * A profile that declares no lifecycle is not audited. Three runtime profiles
 * and three contract formats carry no status at all, so an empty graph means
 * "no lifecycle here", never "no state is legal".
 *
 * @param {{path: string, profileId: string, sequence: string[], created?: boolean}[]} histories
 * @param {Map<string, {allowed?: string[], entry?: string[], transitions?: {from: string, to: string}[]}>} lifecycles
 * @returns {{path: string, profileId: string, reason: string}[]} findings, in input order
 */
export function auditLifecycleHistories(histories, lifecycles) {
  const findings = [];
  for (const {
    path: candidate,
    profileId,
    sequence,
    created = false,
    executionFindings = [],
  } of histories) {
    findings.push(
      ...executionFindings.map((finding) => ({ ...finding, profileId })),
    );
    const lifecycle = lifecycles.get(profileId);
    const allowed = lifecycle?.allowed ?? [];
    if (allowed.length === 0) continue;
    const permitted = new Set(
      (lifecycle.transitions ?? []).map(({ from, to }) => `${from}\0${to}`),
    );
    const states = new Set(allowed);
    for (const state of sequence) {
      if (!states.has(state)) {
        findings.push({
          path: candidate,
          profileId,
          reason: `${profileId} status ${state} is not allowed`,
        });
      }
    }
    const entry = lifecycle.entry ?? [];
    if (
      created &&
      sequence.length > 0 &&
      states.has(sequence[0]) &&
      !entry.includes(sequence[0])
    ) {
      findings.push({
        path: candidate,
        profileId,
        reason: `${profileId} cannot be created as ${sequence[0]}; entry states are ${entry.join(", ")}`,
      });
    }
    for (const [from, to] of sequence
      .map((state, index) => [state, sequence[index + 1]])
      .slice(0, -1)) {
      if (!permitted.has(`${from}\0${to}`)) {
        findings.push({
          path: candidate,
          profileId,
          reason: `${profileId} transition ${from} -> ${to} is not permitted`,
        });
      }
    }
  }
  return findings;
}

/**
 * Recorded history findings that are real and cannot be repaired.
 *
 * A committed step cannot be made legal, so a finding against one stays true
 * forever. Left unmarked they accumulate, and a report that is permanently red
 * stops being read — which is the failure this whole audit exists to prevent.
 * An entry states what happened and what was done instead, so the report can
 * separate history it has already accounted for from a step taken today.
 *
 * This is not an exemption list. Nothing here is forgiven; each entry is a
 * violation the repository carries, and the ledger is where a reader finds out
 * that it is known rather than unnoticed.
 */
// No document here has a recorded history exception.
export const HISTORY_ACKNOWLEDGEMENTS = new Map();

/**
 * Split recorded findings into the ones already accounted for and the rest.
 *
 * A ledger entry matching no finding is itself reported: either the history was
 * rewritten, or the entry was written against a finding that never existed, and
 * both make the ledger describe a repository other than this one.
 *
 * @param {{path: string, profileId: string, reason: string}[]} findings
 * @param {Map<string, string>} acknowledgements
 * @returns {{unacknowledged: object[], acknowledged: object[], stale: string[]}}
 */
export function partitionAcknowledged(
  findings,
  acknowledgements = HISTORY_ACKNOWLEDGEMENTS,
) {
  const seen = new Set();
  const unacknowledged = [];
  const acknowledged = [];
  for (const item of findings) {
    const key = `${item.path}\0${item.reason}`;
    if (acknowledgements.has(key)) {
      seen.add(key);
      acknowledged.push({ ...item, note: acknowledgements.get(key) });
    } else {
      unacknowledged.push(item);
    }
  }
  const stale = [...acknowledgements.keys()].filter((key) => !seen.has(key));
  return { unacknowledged, acknowledged, stale };
}
