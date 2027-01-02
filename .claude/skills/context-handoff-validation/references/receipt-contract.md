---
title: "Handoff Receipt and Controller Context"
version: "0.6.0"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
skill: "context-handoff-validation"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Handoff Receipt and Controller Context

## 문서 개요

### 목적과 독자

For whoever writes or reads a handoff receipt: the fields of the comparison input.

### 책임과 적용 범위

It covers this Skill only; [SKILL.md](../SKILL.md) owns the procedure.

## 내용 계약

### 입력과 전제

Read [SKILL.md](../SKILL.md) first.

### 본문과 규칙

#### When To Read This

Read before generating or interpreting an input for
[the comparison helper](../scripts/receipt-contract.mjs). This is the field
owner; prompts and pipelines reference it instead of copying a second schema.
Versions 2 and 3 reject missing/unknown keys, invalid types and duplicate
path/check identities. Both inputs must use the same version; version 1 is
rejected. Identifiers and evidence references are nonempty strings.

##### Execution Brief

The explicit entry is `validate-handoff.mjs --receipt <json> --context <json>
--repo <directory> --brief <json> --request <json>`. The controller runs it
before the applicable dispatch, state change or resume. Collect current
request identity and approval independently of the brief, stored memory and
worker output. Follow the existing redaction and safe-input rules for all
four files. The brief and request options must be supplied together. A legacy
receipt-only invocation remains a handoff comparison.

A brief and a request that agree prove nothing about the instruction when
one author wrote both; a brief is not a capability. Pass the authoritative
instruction bytes (the operator's saved message, or the governing Task
section) with `--request-source <file>`. The CLI hashes those bytes, and
`request_digest` in the request and the brief must equal that SHA-256, or the
result is `NEEDS_REVALIDATION` with `BRIEF_REQUEST_SOURCE`. Every brief-bound
result reports `request_source`: `digest-verified` when the bytes matched,
`caller-asserted` when no source was given. A caller-asserted PASS shows that
the inputs are consistent with each other. It does not show that the
operator gave the instruction. The source file follows the same safe-input
rules and must differ from the other four inputs.

The 1.0.0 BriefRecord carries `contract_version`, `brief_id`, positive
`revision`, `request_ref`, `request_digest` (SHA-256 of the authoritative
request), `request_revision`, `workspace_id` (the handoff `worktree_id`), and
`baseline_id` (the handoff HEAD). It records `goal`, `in_scope`, `out_of_scope`,
`constraints`, `acceptance_criteria`, `known_facts`, `assumptions`,
`unresolved_questions`, `risk`, `authority_ref`, `allowed_mutations`,
`expected_checks`, `material_inputs` and `state`.

- Scope lists contain repository-relative paths. Mutations name an exact
  `scope:kind:path` with a version 3 approval of that action. Exclusions
  cover that path and its descendants. Material inputs map a path to SHA-256
  and must be present in the inspected receipt snapshot.
- Facts carry cited sources. Questions record the question, recommendation
  and affected action names or mutation keys. Explain the available choice
  and why it matters in the recommendation. Only affected work stops on an
  unresolved question. Use `discovered`, `needs-clarification`, `ready`,
  `stale` or `withdrawn` for the brief state and `low`, `medium` or `high` for
  risk. Keep Task status and acceptance in the owning Task.
- The independent request supplies the shared request identity, goal, scope,
  constraints, acceptance criteria, risk, authority reference, expected
  check labels and material inputs. It also supplies `withdrawn` (boolean),
  `action` (`inspection`, `draft-authoring`, `implementation`, `operation` or
  `completion`), `authority_kind` (`current-request`, `approved-contract` or
  `draft`) and `mutations` (`{path, scope, kind}` arrays). `expected_checks`
  equals the current context's required labels for this boundary. Future
  acceptance work belongs in `acceptance_criteria`. Execution requires an
  active referenced handoff approval. Each mutation must match the scope,
  path and action of an active approval cited by the version 3 handoff.
  Separate approvals can cover the two sides of a rename. `inspection`
  permits no mutation.

Exit 3 means the request, baseline or material input needs revalidation.
Exit 4 blocks withdrawn, unresolved, draft-only execution or an authority or
scope mismatch. A draft can inform inspection and independently authorized
draft authoring. Exit 2 flags malformed input. A PASS compares local inputs
and the live Git snapshot. Native tools retain their actual sandbox and
approval rules. This entry does not automate decisions based on provider
transcripts, dispatch workers, or prove that every provider action invokes it.

##### Receipt

| Key                           | Shape and meaning                                                                                                                                                                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| schema_version                | Integer 2 for historical path/state comparison or 3 for action-bound comparison                                                                                                                                                                  |
| task_id, repo_id, worktree_id | Controller task identity and actual repository/worktree fingerprints                                                                                                                                                                             |
| base_head                     | Lowercase 40-character SHA for the recorded state                                                                                                                                                                                                |
| files                         | Array of `{path, sha256}`; SHA-256 is lowercase 64 hex characters; explicit null records absence                                                                                                                                                 |
| approval_refs                 | Array of `{id, scope, revision}` referring to independent current approvals                                                                                                                                                                      |
| ownership                     | `{writer, read, write}`; read/write are unique exact repository-relative path arrays, not glob patterns                                                                                                                                          |
| changes                       | Array of `{path, kind, scope}`; kind is added, modified, deleted or untouched; changed writes need a matching scoped approval                                                                                                                    |
| checks                        | Array of `{label, argv, head, files, exit_code, required, result, evidence_ref}`; argv is a nonempty string array, files uses the same hash shape, required is boolean, exit_code is integer or null, result is passed/failed/skipped/unobserved |
| unresolved                    | Array of `{id, blocking, next_action}`; blocking is boolean                                                                                                                                                                                      |
| budget                        | `{attempts, tokens, observation_source}`; each metric is `{max, used}`, nonnegative safe integers or null; unknown is not estimated                                                                                                              |
| redaction                     | `{complete, classification}`; complete is boolean, private always blocks                                                                                                                                                                         |

A deleted path must have null recorded hash; added/modified paths must have a
hash. These are handoff declarations, not reconstruction of Git history. Every
recorded path belongs to the declared read/write ownership; every write path
must have a recorded hash or explicit absence and active path-level approval.

##### Independent Controller Context

Context has exactly `schema_version`, `task_id`, `repo_id`, `worktree_id`,
`approvals`, `ownership`, `required_checks`, `budget`, `allowed_classifications`.

- Version 2 approvals are `{id, scope, revision, active, paths}`. Version 3
  approvals add `actions`: a nonempty unique subset of `added`, `modified`,
  `deleted`. Each selected action applies to every exact path in that record;
  use separate records when path actions differ. `untouched` never grants a
  write. The controller selects actions independently from current trusted
  human authority; a receipt or role phrase cannot supply them. Revoked or
  stale references cannot be repaired by `approved: true` in a receipt.
- Ownership: `{writer, read, write, conflicts}`. A conflict is `{path, writer}`;
  overlap with another writer blocks the receipt's write set.
- Required checks: `{label, paths}` entries, with unique labels and exact path
  scopes. The controller decides which checks and file hashes are required;
  the receipt cannot downgrade them by changing its required flag. Required
  checks must have exit 0, passed result, current HEAD and current scoped hashes.
- Budget uses the receipt metric shape but comes from current controller
  observations. Exhaustion blocks; a known limit with unknown usage blocks;
  differing observations require revalidation. Null/null remains unmeasured,
  not proof of available tokens.
- Allowed classifications: unique strings selected for this task, normally
  public/internal. A private classification or incomplete redaction blocks.

Context must come from a separately selected controller source; pointing both
CLI inputs at the same file is rejected. Two fabricated copies still cannot
establish authority: this local tool is not an authentication service.
Version 2 remains a historical path/state comparison and cannot authorize a
protected operation in the scope audit. That audit takes the four files in
`SCOPE_BOUNDARY_RECEIPT`, `SCOPE_BOUNDARY_CONTEXT`, `SCOPE_BOUNDARY_BRIEF`, and
`SCOPE_BOUNDARY_REQUEST`. Select the controller context and request anew after
material changes. The audit requires version 3, matches the brief-bound
path, scope and receipt kind to actual Git A/M/D operations, and checks
staged bytes against the observed worktree hash. Rename requires
source `deleted` and destination `added`; unsupported protected copies stop.
Current staged bytes that differ from the reviewed worktree bytes stop. For
unstaged/all comparison, the actual worktree observation remains the input.

##### Repository Snapshot and CLI

[The snapshot helper](../scripts/repository-snapshot.mjs) reads Git itself.
`repo_id` is SHA-256 of `repository:` plus the canonical Git common directory;
`worktree_id` is SHA-256 of `worktree:` plus the canonical worktree root. A
relocated checkout has a changed identity and needs new controller evidence.
The exported `inspectRepository({repoRoot, paths, timeoutMs=30000, gitExecutable})`
returns `{head, repo_id, worktree_id, files}`; it does not produce approvals.

Only `--help` alone, or all of `--receipt`, `--context`, `--repo` are required.
The controller may also supply both `--git-executable <absolute git>` and
`--git-sha256 <lowercase SHA-256>`, corresponding to `gitExecutable: {path, sha256}`.
Partial or malformed explicit pins fail closed; they never fall back to PATH.
Receipt, context and recorded `checks.argv` data cannot select an executable.
This optional controller input is not executable provenance or approval by itself.

Explicit pin mode requires `--repo` to resolve to the canonical worktree top
with a regular `.git` file or directory entry, without following a linked entry.
It rejects a Git path inside that worktree, private/relative/device/network paths,
linked path components and nonregular or multiply linked files. The same absolute
Git path, SHA-256 and file identity are checked before and after each of the three
fixed-argument Git calls. A failed pin or observation stops without basename
fallback. Omitted pin options preserve the existing PATH and subdirectory mode.
Hash and pathname checks cannot make OS execution atomic or authenticate a
controller's software choice; concurrent replacement remains a residual boundary.
Relative input paths use cwd; inspected file paths use the discovered repository
root, including when invoked from a subdirectory. Inputs are at most 1 MiB each.
Each Git subprocess has a 30-second timeout, shell disabled and explicit argv;
Git environment overrides cannot redirect the inspected repository. No recorded
check command is executed. Only regular files are hashed; nonexistent paths
produce null, while inaccessible, dangling-link or wrong-kind paths are errors.

Absolute/traversal/encoded paths, Git internals, credential/private-provider
paths and external symlinks are refused before their content is read. An internal
symlink to a private path is also refused. Error output contains stable codes,
not raw input, subprocess stderr or secret values. A same-user filesystem race
is not eliminated by this non-atomic snapshot.

| Status             | Exit | Receiver action                                                        |
| ------------------ | ---- | ---------------------------------------------------------------------- |
| PASS               | 0    | Continue only within separately granted authority                      |
| NEEDS_REVALIDATION | 3    | Reobserve HEAD/files/checks/budget; repeat comparison                  |
| BLOCKED            | 4    | Resolve approval, owner, required evidence, budget or privacy conflict |
| INPUT_ERROR        | 2    | Fix schema/arguments or missing/inaccessible tools/files; no write     |

JSON output is `{status, reason_codes, checked_head, checked_paths,
blocking_checks, limitations}`. `blocking_checks` contains zero-based receipt
check indices rather than echoing untrusted labels. Private/unsafe path rejection
returns no checked paths. A comparison can report both blocked and stale reasons;
BLOCKED takes precedence. Missing snapshot entries are errors, not absence.

##### Synthetic Cases

The pure comparison test consumes these fixtures; their fabricated identities
and hashes are not a current-worktree approval or execution record:

- [Valid comparison](../assets/cases/valid.json)
- [Stale HEAD](../assets/cases/stale.json)
- [Revoked approval](../assets/cases/revoked.json)

Each contains `input` with receipt/context/current and `expected_status`.
The CLI tests independently construct real temporary repositories and exercise
arguments, redaction, size/time bounds, symlink refusal and command nonexecution.

## 적용과 확인

### 적용 방법

Write the receipt and the controller context separately, then run the comparison
helper with both.

### 확인 기준

The helper accepts both inputs and reports PASS; a missing or unknown key is rejected.

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)

### 외부 근거

No external source applies.
