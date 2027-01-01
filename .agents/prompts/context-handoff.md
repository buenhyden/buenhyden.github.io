---
title: "Context Handoff Contract"
version: "1.4.1"
type: "governance/prompt-contract"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-02"
artifact_id: "GOV-PROMPT-CONTEXT-HANDOFF"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Context Handoff Contract

## 문서 개요

### 목적과 독자

Produce the record that lets the next agent, or the same agent after a restart,
resume without the conversation. A handoff is a message label, not a repository
path; it is persisted only when the router selects a canonical owner for it, and
otherwise it is passed as a structured message and discarded.

This prompt owns evidence-gathering and generation guidance. The
[receipt contract](../skills/context-handoff-validation/references/receipt-contract.md)
owns the versioned field schema and the skill owns validation; do not copy that
schema into another policy or invent fields from conversation memory.

### 책임과 적용 범위

This contract owns the one output described under
[Output Contract](#output-contract). It approves nothing and starts no other work.

## 내용 계약

### 입력과 전제

- The owning Task path and its specification identity.
- `git rev-parse HEAD` and `git status --porcelain` at the moment of handoff.
- The commands already executed in this unit and their exit status.
- The approvals actually granted, including exact path and action, from the
  request that granted them.

Nothing is inferred from recall. A result with no command behind it is omitted
rather than estimated.

### 본문과 규칙

#### Invocation

Read at a boundary the recipient cannot reconstruct: handing work to another
agent or Role, ending a work unit that another unit depends on, or recording the
resume point before a long or interruptible operation.

#### Retirement

Keep this generation prompt while it supplies distinct evidence-gathering and
human-context guidance. An executable validator does not replace those duties.
Retire it only when another approved generation owner absorbs them, and update
the operation-policy link in the same change; field validation already belongs
to the skill's contract.

#### Output Contract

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

## 적용과 확인

### 적용 방법

Read it when [Invocation](#invocation) says so, and return only the
[Output Contract](#output-contract).

### 확인 기준

Run the [validation procedure](../skills/context-handoff-validation/SKILL.md).
Only a current PASS permits resuming within existing authority; stale, blocked
or input/tool-error results stop writes and name the required next action.
Inspect actual check evidence: schema validity alone cannot prove execution.
Do not expose secret values, credential-shaped strings or private content.

## 관계와 출처

### 관련 문서

- [`README.md`](README.md)
- [`../governance/agent-operation.md`](../governance/agent-operation.md)
- [`0003-approval.md`](../../docs/00.workspace/04.quality/0003-approval.md)

### 외부 근거

No external source applies.
