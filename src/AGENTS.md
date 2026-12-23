---
title: "AGENTS — src"
version: "1.1.0"
type: "common/agents-entry"
status: "active"
owner: "frontend-implementer"
updated: "2026-12-23"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# AGENTS.md — src

## 문서 개요

### 목적과 독자

Agent entry for this working root. People read [README.md](README.md). The repository entry
[AGENTS.md](../AGENTS.md) and the [common router](../.agents/README.md) apply first; this
file adds what is specific to this root.

### 책임과 적용 범위

The site's code: the Next.js app routes and pages (`app`), the components (`components`), the styles and the libraries that load posts, routes and settings (`lib`). Renewal and redesign of the blog's pages happen here, against `DESIGN.md` and `PRODUCT.md`.

Frontend scope for `app`, `components` and styles; Backend scope for `lib`, as defined in [Scopes](../.agents/governance/scopes.md). Work outside it needs its own approval.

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

- [sdlc](../docs/00.workspace/03.process/0001-sdlc.md)
- [quality](../docs/00.workspace/04.quality/0002-quality.md)
- [DESIGN](../DESIGN.md)
- [PRODUCT](../PRODUCT.md)

Read this file before changing files here. Use these Roles and Skills; read a
Skill's canonical `SKILL.md` before using it.

Roles:

- [frontend-implementer](../.agents/roles/frontend-implementer.md) — Claude [mirror](../.claude/agents/frontend-implementer.md), Codex [projection](../.codex/agents/frontend-implementer.toml)
- [backend-implementer](../.agents/roles/backend-implementer.md) — Claude [mirror](../.claude/agents/backend-implementer.md), Codex [projection](../.codex/agents/backend-implementer.toml)
- [accessibility-auditor](../.agents/roles/accessibility-auditor.md) — Claude [mirror](../.claude/agents/accessibility-auditor.md), Codex [projection](../.codex/agents/accessibility-auditor.toml)
- [performance-analyst](../.agents/roles/performance-analyst.md) — Claude [mirror](../.claude/agents/performance-analyst.md), Codex [projection](../.codex/agents/performance-analyst.toml)
- [seo-aeo-strategist](../.agents/roles/seo-aeo-strategist.md) — Claude [mirror](../.claude/agents/seo-aeo-strategist.md), Codex [projection](../.codex/agents/seo-aeo-strategist.toml)
- [code-reviewer](../.agents/roles/code-reviewer.md) — Claude [mirror](../.claude/agents/code-reviewer.md), Codex [projection](../.codex/agents/code-reviewer.toml)

Skills:

- [component-patterns](../.agents/skills/component-patterns/SKILL.md) — Claude [link](../.claude/skills/component-patterns)
- [fullstack-website](../.agents/skills/fullstack-website/SKILL.md) — Claude [link](../.claude/skills/fullstack-website)
- [code-reviewer](../.agents/skills/code-reviewer/SKILL.md) — Claude [link](../.claude/skills/code-reviewer)

##### Execution

- A page or component change follows `DESIGN.md`; a change that alters what a page must do starts from a Requirement under `docs/01.requirements`.
- Code under `lib` reads only this repository's inputs: `content/`, `config/` and the generated files under `generated`.
- A redesign keeps the published addresses and both languages unless its Spec says otherwise.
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
npm run lint
npm run typecheck
npm run validate:public-copy
npm run test:unit
npm run test:integration
npm run build
npm run verify:export
```

## 관계와 출처

### 관련 문서

The policies, Roles and Skills this entry requires are linked under
[Intake](#intake).

### 외부 근거

No external source applies; the linked repository policies own every rule.
