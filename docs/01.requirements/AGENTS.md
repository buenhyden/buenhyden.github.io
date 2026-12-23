---
title: "AGENTS — docs/01.requirements"
version: "1.3.0"
type: "common/agents-entry"
status: "active"
owner: "agent-runtime-engineer"
updated: "2026-12-23"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# AGENTS.md — docs/01.requirements

## 문서 개요

### 목적과 독자

Agent entry for this stage. People read [README.md](README.md). The repository
entry [AGENTS.md](../../AGENTS.md), the [common router](../../.agents/README.md)
and the [docs entry](../AGENTS.md) apply first; this file adds what is specific
to this stage.

### 책임과 적용 범위

Durable, solution-independent Requirement Packages (`REQ-####`). A requirement states the outcome and its acceptance, never the design that meets it.

Documentation and Product scopes, as defined in [Scopes](../../.agents/governance/scopes.md). Work outside it needs its own approval.

## 내용 계약

### 입력과 전제

The inputs are the approved request, the Task that owns it and the policies listed
under [Intake](#intake).

### 본문과 규칙

#### Instruction Precedence

Work in another working root follows that root's own `AGENTS.md`; the list is in
[Runtime entry](../../.agents/governance/runtime-entry.md). This file restates no policy and widens no
approval: a Role, Skill or path named here grants no approval, and the repository
[AGENTS.md](../../AGENTS.md) and the [common router](../../.agents/README.md) stay above it.

#### Workflow

##### Intake

Read these policies first:

- [SDLC](../00.workspace/03.process/0001-sdlc.md)
- [Documentation](../00.workspace/03.process/0003-documentation.md)
- [Document lifecycle](../00.workspace/03.process/0002-document-lifecycle.md)
- [Approval](../00.workspace/04.quality/0003-approval.md)

Read this file, and the nearer stage `AGENTS.md` when one exists, before changing
files here. Use these Roles and Skills; read a Skill's canonical `SKILL.md` before
using it.

Roles:

- [requirements-author](../../.agents/roles/requirements-author.md) — Claude [mirror](../../.claude/agents/requirements-author.md), Codex [projection](../../.codex/agents/requirements-author.toml)
- [doc-governor](../../.agents/roles/doc-governor.md) — Claude [mirror](../../.claude/agents/doc-governor.md), Codex [projection](../../.codex/agents/doc-governor.toml)
- [tech-reviewer](../../.agents/roles/tech-reviewer.md) — Claude [mirror](../../.claude/agents/tech-reviewer.md), Codex [projection](../../.codex/agents/tech-reviewer.toml)

Skills:

- [technical-writer](../../.agents/skills/technical-writer/SKILL.md) — Claude [link](../../.claude/skills/technical-writer)

##### Execution

- Create a requirement only for a durable need that outlives one change; change-local behaviour belongs in a Spec.
- Requirement IDs are `REQ-####-FR-####`, `REQ-####-NFR-####` and `REQ-####-IF-####`; issued IDs are never reused. A retired ID stays in place with its retirement date.
- Status moves from `draft` to `approved` only on the operator's instruction.
- When a Spec package retires, add its row to the retired list of the `docs/03.specs` README with its outcome and current owner; do not link the deleted path.
- Update this folder's README index in the same change as any status or file change.

- Work inside the approved scope. The owning Task records execution, evidence
  and criterion decisions.

Execution, evidence and criterion decisions go to the owning Task under
[`docs/03.specs`](../../docs/03.specs/README.md). Shared workspace memory is
context, never evidence. Work that belongs to another working root is handed to
that root's Roles.

#### Boundaries

##### Authority

Stop and ask the operator when the work leaves the scope above, when an action
needs an approval that was not given, or when a required check fails and the fix
would leave that scope. Resume only on the operator's recorded answer.

##### Secrets and External Effects

Push, merge, release and deployment need their owners' explicit approval, as the
[Approval policy](../00.workspace/04.quality/0003-approval.md) sets. Secrets stay in GitHub
Environments or untracked files and never enter a commit. Never fabricate
approvals, results or independent reviews.

#### Reporting

Select the narrow checks the [Quality policy](../00.workspace/04.quality/0002-quality.md) names and record
the actual commands and results in the owning Task, including failures and checks
not run. A passing static check does not prove native discovery, invocation or
Hook enforcement.

## 적용과 확인

### 적용 방법

Read [Intake](#intake) before the first change, work as [Execution](#execution)
says, then run the checks below.

### 확인 기준

```bash
node scripts/validation/validate-document-index-parity.mjs --requirement-directory docs/01.requirements
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

## 관계와 출처

### 관련 문서

The policies, Roles and Skills this entry requires are linked under
[Intake](#intake).

### 외부 근거

No external source applies; the linked repository policies own every rule.
