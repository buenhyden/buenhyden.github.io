---
title: "AGENTS — docs/03.specs"
version: "1.7.0"
type: "common/agents-entry"
status: "active"
owner: "agent-runtime-engineer"
updated: "2026-12-31"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# AGENTS.md — docs/03.specs

## 문서 개요

### 목적과 독자

Agent entry for this stage. People read [README.md](README.md). The repository
entry [AGENTS.md](../../AGENTS.md), the [common router](../../.agents/README.md)
and the [docs entry](../AGENTS.md) apply first; this file adds what is specific
to this stage.

### 책임과 적용 범위

Current change contracts as Spec packages: `spec.md` (behaviour and acceptance), `design.md` when the change needs one (structure, reasons and decisions), `plan.md` (work units, risk, rollback) and `01.tasks/tsk-####-<slug>.md` (execution, evidence and criterion decisions). A Task is the only execution record.

Documentation scope for the package files; the change itself follows the scope its Spec names, as defined in [Scopes](../../.agents/governance/scopes.md). Work outside it needs its own approval.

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
- [Quality](../00.workspace/04.quality/0002-quality.md)
- [Approval](../00.workspace/04.quality/0003-approval.md)
- [Document lifecycle](../00.workspace/03.process/0002-document-lifecycle.md)

Read this file, and the nearer stage `AGENTS.md` when one exists, before changing
files here. Use these Roles and Skills; read a Skill's canonical `SKILL.md` before
using it.

Roles:

- [architect](../../.agents/roles/architect.md) — Claude [mirror](../../.claude/agents/architect.md), Codex [projection](../../.codex/agents/architect.toml)
- [qa-engineer](../../.agents/roles/qa-engineer.md) — Claude [mirror](../../.claude/agents/qa-engineer.md), Codex [projection](../../.codex/agents/qa-engineer.toml)
- [qa-reviewer](../../.agents/roles/qa-reviewer.md) — Claude [mirror](../../.claude/agents/qa-reviewer.md), Codex [projection](../../.codex/agents/qa-reviewer.toml)
- [code-reviewer](../../.agents/roles/code-reviewer.md) — Claude [mirror](../../.claude/agents/code-reviewer.md), Codex [projection](../../.codex/agents/code-reviewer.toml)
- [doc-governor](../../.agents/roles/doc-governor.md) — Claude [mirror](../../.claude/agents/doc-governor.md), Codex [projection](../../.codex/agents/doc-governor.toml)

Skills:

- [test-automation](../../.agents/skills/test-automation/SKILL.md) — Claude [link](../../.claude/skills/test-automation)
- [code-reviewer](../../.agents/skills/code-reviewer/SKILL.md) — Claude [link](../../.claude/skills/code-reviewer)

##### Execution

- Every Spec answers under `Overview` › `Design` whether it needs a design, by the Decision Test of the [architecture policy](../00.workspace/03.process/0005-architecture.md): a link to `design.md` and the decisions it uses, the ID of another package's design, or `None:` with the reason. The operator approves a design with its Spec, before approving the Plan.
- A new package uses the current form: a Task's Evidence table sits under `Verification Evidence` › `Results` with the columns `Evidence ID | Criteria | Work Unit | Method | Input | Tool and Config | Command | Exit | Result | Location | Required | Resolves`, and criterion decisions go in its Criterion Acceptance table (`Criterion | Intent | Acceptance | Evidence | Decision | Accepted By | Current Owner | Reassigned To`) under `Acceptance Decision` › `Criterion Decisions`.
- Write `accepted` in a Criterion Acceptance row only on the operator's explicit instruction, and name that instruction in the Decision (Basis in the earlier form). The row is a proposal until the operator merges the pull request that carries it.
- Task status moves `draft` → `ready` → `in-progress` → `completed`, or `ready` → `completed` when the work finishes in one change; `ready` or `in-progress` may stop at `blocked` and return, and `blocked` may end in `completed`. While an approved Spec or Plan is back in `in-review`, its `ready` and `in-progress` Tasks and items are `blocked`, as the [lifecycle policy](../00.workspace/03.process/0002-document-lifecycle.md#maintenance) sets. `cancelled` needs the Task's recorded cancellation row under `Execution Log` › `Blockers and Decisions`. A multi-item Task keeps its Execution Items table under `Execution Log` › `Work Performed` and no frontmatter status. Record actual commands and results, including failures and checks not run.
- The final Task carries the promotion table (`Meaning | Owner | Disposition | Target | Consumer Update | Verification | Accepted By | Residual`) under `Handoff` › `Promotion Receipt`, closing each meaning the Plan's promotion table names: where it now lives, the ID or commit that carries it, the consumers updated, the check, the acceptance it rests on and what remains.
- Once a package is completed, superseded or cancelled and no current work depends on it, record it in the retired list of this stage README and delete its body; cite it afterwards by its ID and current owner, never as a link.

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
node scripts/validation/audit-package-coherence.mjs --check
node scripts/validation/validate-document-index-parity.mjs --spec-directory docs/03.specs
node scripts/validation/audit-lifecycle-transitions.mjs --staged
node scripts/validation/audit-metadata-revision.mjs --staged
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

The policies, Roles and Skills this entry requires are linked under
[Intake](#intake).

### 외부 근거

No external source applies; the linked repository policies own every rule.
