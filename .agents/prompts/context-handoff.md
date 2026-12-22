---
title: "Context Handoff Contract"
version: "1.3.1"
type: "governance/prompt-contract"
status: "active"
owner: "prompt-engineer"
updated: "2026-12-22"
artifact_id: "GOV-PROMPT-CONTEXT-HANDOFF"
---

# Context Handoff Contract

## Overview

Produce the record that lets the next agent, or the same agent after a restart,
resume without the conversation. A handoff is a message label, not a repository
path; it is persisted only when the router selects a canonical owner for it, and
otherwise it is passed as a structured message and discarded.

This prompt owns evidence-gathering and generation guidance. The
[receipt contract](../skills/context-handoff-validation/references/receipt-contract.md)
owns the versioned field schema and the skill owns validation; do not copy that
schema into another policy or invent fields from conversation memory.

## Invocation

Read at a boundary the recipient cannot reconstruct: handing work to another
agent or Role, ending a work unit that another unit depends on, or recording the
resume point before a long or interruptible operation.

## Inputs

- The owning Task path and its specification identity.
- `git rev-parse HEAD` and `git status --porcelain` at the moment of handoff.
- The commands already executed in this unit and their exit status.
- The approvals actually granted, including exact path and action, from the
  request that granted them.

Nothing is inferred from recall. A result with no command behind it is omitted
rather than estimated.

## Output Contract

Generate the versioned receipt described by the linked contract from observed
state. Use version 3 when protected actions must be compared; record actual
Git mutation kind as well as path. Use the snapshot helper
(`.agents/skills/context-handoff-validation/scripts/repository-snapshot.mjs`)
for current identities/HEAD/hashes and actual
check evidence for results. Preserve intentionally untouched paths as declared
changes, unresolved dependencies as blocking/nonblocking actions, and unknown
budget observations as null. Never insert an approval flag as authority.

Keep human context, risks and rollback notes in the owning Task or accompanying
handoff message; reference their owner rather than embedding private text in the
JSON. The recipient independently selects current approval, ownership and required
check scope, including action for version 3, for the context input. A generator must not manufacture that context
by copying its own receipt.

At resume, retain completed Task commit evidence and the next unfinished action.
Follow [the resume decision](../governance/agent-operation.md#resume-decision),
including source invalidation and required unknown limits. Those unresolved
conditions stay blocking until the controller has actual resolving evidence.

## Validation

Run the [validation procedure](../skills/context-handoff-validation/SKILL.md).
Only a current PASS permits resuming within existing authority; stale, blocked
or input/tool-error results stop writes and name the required next action.
Inspect actual check evidence: schema validity alone cannot prove execution.
Do not expose secret values, credential-shaped strings or private content.

## Retirement

Keep this generation prompt while it supplies distinct evidence-gathering and
human-context guidance. An executable validator does not replace those duties.
Retire it only when another approved generation owner absorbs them, and update
the operation-policy link in the same change; field validation already belongs
to the skill's contract.

## Related Documents

- [`README.md`](README.md)
- [`../governance/agent-operation.md`](../governance/agent-operation.md)
- [`0003-approval.md`](../../docs/00.workspace/04.quality/0003-approval.md)
