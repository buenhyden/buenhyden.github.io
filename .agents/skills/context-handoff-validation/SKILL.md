---
name: "context-handoff-validation"
description: "Compare a handoff receipt with current repository state and separately supplied controller authority before provider transfer, resumed work or a write-owner transition. Detect stale hashes, revoked approval, conflicting writers and incomplete checks. Does not generate approvals, execute recorded commands or replace code review."
metadata:
  title: "Context Handoff Validation"
  version: "0.5.6"
  type: "governance/skill"
  status: "active"
  owner: "agent-evaluation-analyst"
  updated: "2026-12-15"
  artifact_id: "GOV-SKILL-CONTEXT-HANDOFF-VALIDATION"
---

# Context Handoff Validation

## Trigger

### When to Use

Validate whether an existing handoff can be used now. The common
[context-handoff prompt](../../prompts/context-handoff.md) owns generation
instructions; this bundle owns the typed comparison and validation procedure.

- Agents: receiving controller and the selected next owner.
- Inputs: receipt JSON, independently selected current controller context and
  the actual repository/worktree. No private session export or credential file.
- Boundaries: provider transfer, restart/compaction resume and owner-changing
  stage transitions. Ordinary prose summaries alone do not satisfy this check.

### When Not to Use

The standalone comparator cannot authenticate the controller's context or prove
that a reported command actually ran. The receiver must inspect the cited check
evidence. Snapshot success is not an atomic lock or publication approval.

Generating a handoff belongs to the common
[context-handoff prompt](../../prompts/context-handoff.md), not to this bundle.
This procedure does not generate approvals, execute recorded commands or replace
code review, and it never widens the existing approval/sandbox scope.

## Procedure

### Steps

- The receipt JSON, prepared through the generation contract and inspected
  against [the receipt contract](references/receipt-contract.md).
- The current controller context, selected independently from current approval
  and ownership evidence, including exact actions for version 3.
- The actual repository/worktree, and optionally a separately selected
  controller Git binary pinned by path and SHA-256.

1. Read [the receipt contract](references/receipt-contract.md) to prepare or
   inspect inputs. The controller selects context from current approval and
   ownership evidence, including exact actions for version 3. Never copy a
   receipt into the context to self-authorize.
2. Validate input classification before repository reads. Use synthetic/public
   examples only; do not include raw private notes, secrets or logs. A redaction
   flag is a claim to review, not a secret scanner or permission grant.
3. Run [the CLI](scripts/validate-handoff.mjs) against those selected files.
   It reads HEAD and hashes, compares required check scopes and returns JSON;
   it does not execute any `checks.argv` or modify repository files.
   Before dispatching a writer, applying a state change or resuming execution,
   include the current brief and independently selected request with
   `--brief <json> --request <json>`. Add `--request-source <file>` with the
   authoritative instruction bytes when they exist: only that binds the
   request digest to a source, and the result states `request_source`.
   Use the brief binding in the
   [receipt contract](references/receipt-contract.md#execution-brief) for the
   controller input and failure codes. To make the pre-edit hook refuse later
   writes after a new request or changed input, run
   [admit-brief.mjs](../../../scripts/ops/admit-brief.mjs) with the same arguments instead; it admits the
   brief only on that PASS ([Agent Operation](../../governance/agent-operation.md#communication-and-handoff)).
4. Continue only on PASS, inside the existing approval/sandbox scope. On
   NEEDS_REVALIDATION, reobserve the changed state and affected checks. On
   BLOCKED, resolve the named authority/evidence conflict. Input/tool errors
   stop the handoff; do not retry indefinitely or widen permissions. A protected
   operation additionally needs version 3 action/actual Git kind and
   input-byte agreement; version 2 PASS compares historical path/state only.
5. If the state changes after validation, validate again before writing. Record
   the result and unresolved actions in the owning Task; the CLI creates no
   receipt cache or second progress store.

### Failure Handling

NEEDS_REVALIDATION stops writes until the changed state and affected checks are
reobserved; BLOCKED stops them until the named authority/evidence conflict is
resolved. An input or tool error ends the handoff without indefinite retries or
wider permissions, and missing input files are returned as missing-input status
rather than assumed. A required check that was skipped never becomes PASS. The
result and unresolved actions go to the owning Task for the controller.

## Outputs

### Artifacts

- The CLI's JSON result: PASS, NEEDS_REVALIDATION, BLOCKED or an input/tool
  error, from comparing HEAD, hashes and required check scopes.
- The result and unresolved actions recorded in the owning Task, which the
  receiving controller and the selected next owner act on. The CLI writes no
  repository file, receipt cache or second progress store.

### Handoff

Related documents:

- [Agent operation policy](../../governance/agent-operation.md)

## Verification

### Checks

From the repository root, use current controller-selected inputs. Write the
input files inside the repository, in the scratch surface the
[Workspace policy](../../../docs/00.workspace/01.project/0001-workspace.md) names
(`<scratch>` below). The shared write-path policy refuses any write outside the
workspace, such as `/tmp`, so inputs placed there never exist and the validator
stops on `INPUT_ACCESS`. Delete the inputs after recording the result.

```bash
node .agents/skills/context-handoff-validation/scripts/validate-handoff.mjs --help
node .agents/skills/context-handoff-validation/scripts/validate-handoff.mjs --receipt <scratch>/receipt.json --context <scratch>/context.json --repo .
node .agents/skills/context-handoff-validation/scripts/validate-handoff.mjs --receipt <scratch>/receipt.json --context <scratch>/context.json --repo . --brief <scratch>/brief.json --request <scratch>/request.json
node --test tests/runtime/handoff-validation.test.mjs tests/runtime/handoff-cli.test.mjs
```

A separately selected controller Git binary can be pinned with the paired
`--git-executable <absolute git>` and `--git-sha256 <SHA-256>` options. Explicit
pin mode requires the canonical worktree top and rejects unsafe paths or changed
bytes without falling back to PATH; omitted options preserve legacy discovery.
The [receipt contract](references/receipt-contract.md#repository-snapshot-and-cli)
owns its exact input and non-atomicity limits. Recorded receipt/context fields and
check arguments do not grant this selection or execute commands.

The snapshot's Git calls trust only the exact repository root under inspection
(`safe.directory` for that root, on the command line) and turn `core.fsmonitor`
off. A sandboxed agent that runs as another account than the checkout owner, as
Codex does on Windows, otherwise gets Git's dubious-ownership refusal and the
validator stops with `GIT_TOOL_ERROR`. No user or system Git setting changes.

Do not assume the example input files exist. Prepare them through the generation
contract or return missing-input status. The tests consume the secret-free
[cases](references/receipt-contract.md#synthetic-cases) and isolated Git fixtures;
they do not prove native automatic selection. Exercise valid, stale and revoked
inputs explicitly before adoption. Required skipped checks cannot become PASS.

### Limits

Completion covers a CLI result for the current inputs and, before any write, a
fresh validation of state that changed after it. The tests prove the comparator
against synthetic cases and isolated Git fixtures, not native automatic
selection. Continuing on PASS stays with the selected next owner inside the
existing scope; the receiver still inspects the cited check evidence.
