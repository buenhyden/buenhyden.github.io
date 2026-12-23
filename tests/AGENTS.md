---
title: "AGENTS — tests"
version: "1.1.1"
type: "common/agents-entry"
status: "active"
owner: "qa-engineer"
updated: "2026-12-23"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# AGENTS.md — tests

## 문서 개요

### 목적과 독자

Agent entry for this working root. People read [README.md](README.md). The repository entry
[AGENTS.md](../AGENTS.md) and the [common router](../.agents/README.md) apply first; this
file adds what is specific to this root.

### 책임과 적용 범위

The site's tests grouped by kind: `contracts` (the real content and taxonomy), `unit` (loader, search, components, scripts), `integration` (markdown pipeline with sanitize, script CLIs, hook adapters), and `e2e` (Playwright checks on `./out`). A test protects a current behaviour; a test of removed behaviour is deleted with it.

QA scope, as defined in [Scopes](../.agents/governance/scopes.md). Work outside it needs its own approval.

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

- [quality](../docs/00.workspace/04.quality/0002-quality.md)
- [validation](../docs/00.workspace/04.quality/0001-validation.md)

Read this file before changing files here. Use these Roles and Skills; read a
Skill's canonical `SKILL.md` before using it.

Roles:

- [qa-engineer](../.agents/roles/qa-engineer.md) — Claude [mirror](../.claude/agents/qa-engineer.md), Codex [projection](../.codex/agents/qa-engineer.toml)
- [qa-reviewer](../.agents/roles/qa-reviewer.md) — Claude [mirror](../.claude/agents/qa-reviewer.md), Codex [projection](../.codex/agents/qa-reviewer.toml)
- [evidence-collector](../.agents/roles/evidence-collector.md) — Claude [mirror](../.claude/agents/evidence-collector.md), Codex [projection](../.codex/agents/evidence-collector.toml)

Skills:

- [test-automation](../.agents/skills/test-automation/SKILL.md) — Claude [link](../.claude/skills/test-automation)
- [test-design-patterns](../.agents/skills/test-design-patterns/SKILL.md) — Claude [link](../.claude/skills/test-design-patterns)
- [mocking-strategy](../.agents/skills/mocking-strategy/SKILL.md) — Claude [link](../.claude/skills/mocking-strategy)

##### Execution

- Fixtures model this repository: published posts and the content package, never private sources.
- Browser tests run against a built export; the cost-guarded smoke suite runs only when the quality policy selects it.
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
npm run test:contracts
npm run test:unit
npm run test:integration
npm run test:workflows
npm run test:e2e
```

## 관계와 출처

### 관련 문서

The policies, Roles and Skills this entry requires are linked under
[Intake](#intake).

### 외부 근거

No external source applies; the linked repository policies own every rule.
