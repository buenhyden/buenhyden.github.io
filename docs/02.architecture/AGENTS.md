---
title: "AGENTS — docs/02.architecture"
version: "1.5.1"
type: "common/agents-entry"
status: "active"
owner: "agent-runtime-engineer"
updated: "2026-12-31"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# AGENTS.md — docs/02.architecture

## 문서 개요

### 목적과 독자

Agent entry for this stage. People read [README.md](README.md). The repository
entry [AGENTS.md](../../AGENTS.md), the [common router](../../.agents/README.md)
and the [docs entry](../AGENTS.md) apply first; this file adds what is specific
to this stage.

### 책임과 적용 범위

Temporary product design that is not implemented yet: Architecture Descriptions (`PROD-AD-####`) and Architecture Decision Records (`PROD-ADR-####`) that live until that development closes. The implemented structure lives in `docs/00.workspace/02.architecture`, and other durable product meaning in `PRODUCT.md`, `DESIGN.md`, `config/{site,taxonomy,schemas}/` and `docs/05.operations`, not here.

Architecture and Documentation scopes, as defined in [Scopes](../../.agents/governance/scopes.md). Work outside it needs its own approval.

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

- [Architecture](../00.workspace/03.process/0005-architecture.md)
- [SDLC](../00.workspace/03.process/0001-sdlc.md)
- [Document lifecycle](../00.workspace/03.process/0002-document-lifecycle.md)
- [Approval](../00.workspace/04.quality/0003-approval.md)

Read this file, and the nearer stage `AGENTS.md` when one exists, before changing
files here. Use these Roles and Skills; read a Skill's canonical `SKILL.md` before
using it.

Roles:

- [architect](../../.agents/roles/architect.md) — Claude [mirror](../../.claude/agents/architect.md), Codex [projection](../../.codex/agents/architect.toml)
- [architecture-reviewer](../../.agents/roles/architecture-reviewer.md) — Claude [mirror](../../.claude/agents/architecture-reviewer.md), Codex [projection](../../.codex/agents/architecture-reviewer.toml)
- [diagram-maker](../../.agents/roles/diagram-maker.md) — Claude [mirror](../../.claude/agents/diagram-maker.md), Codex [projection](../../.codex/agents/diagram-maker.toml)
- [doc-governor](../../.agents/roles/doc-governor.md) — Claude [mirror](../../.claude/agents/doc-governor.md), Codex [projection](../../.codex/agents/doc-governor.toml)

Skills:

- [diagram-patterns](../../.agents/skills/diagram-patterns/SKILL.md) — Claude [link](../../.claude/skills/diagram-patterns)
- [information-architecture](../../.agents/skills/information-architecture/SKILL.md) — Claude [link](../../.claude/skills/information-architecture)

##### Execution

- Design: create a description or ADR only for a change an active Stage 03 Spec carries. Create a new ADR as `proposed` and commit it; accept it in a later commit on the operator's instruction.
- Promote: before the Spec that implements the design closes, follow [architecture promotion](../00.workspace/03.process/0002-document-lifecycle.md#architecture-promotion); it says what moves, where and in which order.
- Close: then delete the description or decision body. Cite a removed document or package by its ID and current owner, never as a link. A durable document never links this stage for its meaning.
- Keep the decision index and description index in step with every status change; an empty index is the normal state when no development is in progress.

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
node scripts/validation/validate-document-index-parity.mjs --adr-directory docs/02.architecture/02.decisions
node scripts/validation/validate-document-index-parity.mjs --architecture-description-directory docs/02.architecture/01.descriptions
node scripts/validation/audit-lifecycle-transitions.mjs --staged
node scripts/validation/validate-cross-links.mjs
```

## 관계와 출처

### 관련 문서

The policies, Roles and Skills this entry requires are linked under
[Intake](#intake).

### 외부 근거

No external source applies; the linked repository policies own every rule.
