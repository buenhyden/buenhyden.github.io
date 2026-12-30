---
title: "AGENTS — docs"
version: "1.2.0"
type: "common/agents-entry"
status: "active"
owner: "doc-governor"
updated: "2026-12-30"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# AGENTS.md — docs

## 문서 개요

### 목적과 독자

Agent entry for this working root. People read [README.md](README.md). The repository entry
[AGENTS.md](../AGENTS.md) and the [common router](../.agents/README.md) apply first; this
file adds what is specific to this root.

### 책임과 적용 범위

Governed SDLC documents for the site: workspace policies (`00.workspace`), requirements (`01`), architecture (`02`), change packages (`03`), operations (`05`), references (`90`) and the Registry and templates (`99`). Every document follows its Registry profile in its current form only.

Documentation, Product, Architecture, Operations and Metadata scopes, as defined in [Scopes](../.agents/governance/scopes.md). Work outside it needs its own approval.

## 내용 계약

### 입력과 전제

The inputs are the approved request, the Task that owns it and the policies listed
under [Intake](#intake).

### 본문과 규칙

#### Instruction Precedence

Work in another working root follows that root's own `AGENTS.md`; the list is in
[Runtime entry](../.agents/governance/runtime-entry.md). This file restates no policy and widens no
approval: a Role, Skill or path named here grants no approval, and the repository
[AGENTS.md](../AGENTS.md) and the [common router](../.agents/README.md) stay above it.

#### Workflow

##### Intake

Read these policies first:

- [documentation](00.workspace/03.process/0003-documentation.md)
- [document-lifecycle](00.workspace/03.process/0002-document-lifecycle.md)
- [sdlc](00.workspace/03.process/0001-sdlc.md)
- [quality](00.workspace/04.quality/0002-quality.md)

Read this file before changing files here. Use these Roles and Skills; read a
Skill's canonical `SKILL.md` before using it.

Roles:

- [doc-governor](../.agents/roles/doc-governor.md) — Claude [mirror](../.claude/agents/doc-governor.md), Codex [projection](../.codex/agents/doc-governor.toml)
- [info-architect](../.agents/roles/info-architect.md) — Claude [mirror](../.claude/agents/info-architect.md), Codex [projection](../.codex/agents/info-architect.toml)
- [doc-writer](../.agents/roles/doc-writer.md) — Claude [mirror](../.claude/agents/doc-writer.md), Codex [projection](../.codex/agents/doc-writer.toml)

Skills:

- [information-architecture](../.agents/skills/information-architecture/SKILL.md) — Claude [link](../.claude/skills/information-architecture)
- [technical-writer](../.agents/skills/technical-writer/SKILL.md) — Claude [link](../.claude/skills/technical-writer)

##### Execution

- Each stage has its own entry; read it before working there: [01.requirements](01.requirements/AGENTS.md), [02.architecture](02.architecture/AGENTS.md), [03.specs](03.specs/AGENTS.md), [05.operations](05.operations/AGENTS.md), [90.references](90.references/AGENTS.md) and [99.templates](99.templates/AGENTS.md). `00.workspace` holds the shared work policies and has no stage entry.
- A change to a route, workflow, content field or document state also updates the diagram that shows it; follow the [Diagram Rules](00.workspace/03.process/0003-documentation.md#diagram-rules).
- Work inside the approved scope. The owning Task records execution, evidence
  and criterion decisions.

Execution, evidence and criterion decisions go to the owning Task under
[`docs/03.specs`](../docs/03.specs/README.md). Work that belongs to another working root is
handed to that root's Roles.

#### Boundaries

##### Authority

Stop and ask the operator when the work leaves the scope above, when an action
needs an approval that was not given, or when a required check fails and the fix
would leave that scope. Resume only on the operator's recorded answer.

##### Secrets and External Effects

Push, merge, release and deployment need their owners' explicit approval, as the
[Approval policy](../docs/00.workspace/04.quality/0003-approval.md) sets. Secrets stay in GitHub
Environments or untracked files and never enter a commit. Never fabricate
approvals, results or independent reviews.

#### Reporting

Select the narrow checks the [Quality policy](../docs/00.workspace/04.quality/0002-quality.md) names and record
the actual commands and results in the owning Task, including failures and checks
not run. A passing static check does not prove native discovery, invocation or
Hook enforcement.

## 적용과 확인

### 적용 방법

Read [Intake](#intake) before the first change, work as [Execution](#execution)
says, then run the checks below.

### 확인 기준

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/audit-package-coherence.mjs --check
node scripts/validation/audit-lifecycle-transitions.mjs --staged
node scripts/validation/validate-cross-links.mjs
node scripts/validation/validate-document-diagrams.mjs
node scripts/validation/validate-repository-boundary.mjs
```

## 관계와 출처

### 관련 문서

The policies, Roles and Skills this entry requires are linked under
[Intake](#intake).

### 외부 근거

No external source applies; the linked repository policies own every rule.
