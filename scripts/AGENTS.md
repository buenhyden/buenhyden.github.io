---
title: "AGENTS — scripts"
version: "1.0.0"
type: "common/agents-entry"
status: "active"
owner: "devops-implementer"
updated: "2026-12-15"
---

# AGENTS.md — scripts

Agent entry for this working root. People read [README.md](README.md). The repository entry
[AGENTS.md](../AGENTS.md) and the [Stage 00 router](../.agents/README.md) apply first; this
file adds what is specific to this root.

## Scope

### Allowed Scope

The prebuild media and SEO/search generators (`media`, `content`), the static export auditor (`audit`), the config, content and export checks (`validate`), the static test server (`test`), the shared libraries (`lib`), and the governance validators (`validation`), setup (`setup`) and hook runtime (`ops`).

Backend scope for `media`, `content` and `lib`; QA scope for `audit`, `validate` and `test`; Governance scope for `validation`, `setup` and `ops`, as defined in [Scopes](../.agents/governance/scopes.md). Work outside it needs its own approval.

### Instruction Precedence

Work in another working root follows that root's own `AGENTS.md`; the list is in
[Runtime entry](../.agents/governance/runtime-entry.md). This file restates no policy and widens no
approval: a Role, Skill or path named here grants no approval, and the repository
[AGENTS.md](../AGENTS.md) and the [Stage 00 router](../.agents/README.md) stay above it.

## Workflow

### Intake

Read these policies first:

- [quality](../docs/00.workspace/04.quality/0002-quality.md)
- [harness](../.agents/governance/harness.md)
- [Scopes](../.agents/governance/scopes.md)

Read this file before changing files here. Use these Roles and Skills; read a
Skill's canonical `SKILL.md` before using it.

Roles:

- [devops-implementer](../.agents/roles/devops-implementer.md) — Claude [mirror](../.claude/agents/devops-implementer.md), Codex [projection](../.codex/agents/devops-implementer.toml)
- [backend-implementer](../.agents/roles/backend-implementer.md) — Claude [mirror](../.claude/agents/backend-implementer.md), Codex [projection](../.codex/agents/backend-implementer.toml)
- [qa-engineer](../.agents/roles/qa-engineer.md) — Claude [mirror](../.claude/agents/qa-engineer.md), Codex [projection](../.codex/agents/qa-engineer.toml)
- [agent-runtime-engineer](../.agents/roles/agent-runtime-engineer.md) — Claude [mirror](../.claude/agents/agent-runtime-engineer.md), Codex [projection](../.codex/agents/agent-runtime-engineer.toml)
- [code-reviewer](../.agents/roles/code-reviewer.md) — Claude [mirror](../.claude/agents/code-reviewer.md), Codex [projection](../.codex/agents/code-reviewer.toml)

Skills:

- [refactoring-catalog](../.agents/skills/refactoring-catalog/SKILL.md) — Claude [link](../.claude/skills/refactoring-catalog)
- [code-reviewer](../.agents/skills/code-reviewer/SKILL.md) — Claude [link](../.claude/skills/code-reviewer)
- [test-automation](../.agents/skills/test-automation/SKILL.md) — Claude [link](../.claude/skills/test-automation)

### Execution

- A generator owns its output's shape; regenerate it rather than edit the output.
- The hook runtime under `ops` and `lib/runtime` changes only with its agent-import and hook checks.
- Work inside the approved scope. The owning Task records execution, evidence
  and criterion decisions.

Execution, evidence and criterion decisions go to the owning Task under
[`docs/03.specs`](../docs/03.specs/README.md). Work that belongs to another working root is
handed to that root's Roles.

## Boundaries

### Authority

Stop and ask the operator when the work leaves the scope above, when an action
needs an approval that was not given, or when a required check fails and the fix
would leave that scope. Resume only on the operator's recorded answer.

### Secrets and External Effects

Push, merge, release and deployment need their owners' explicit approval, as the
[Approval policy](../docs/00.workspace/04.quality/0003-approval.md) sets. Secrets stay in GitHub
Environments or untracked files and never enter a commit. Never fabricate
approvals, results or independent reviews.

## Verification

### Checks

```bash
npm run lint
npm run test:contracts
npm run test:unit
npm run test:workflows
node scripts/validation/validate-agent-imports.mjs
```

### Reporting

Select the narrow checks the [Quality policy](../docs/00.workspace/04.quality/0002-quality.md) names and record
the actual commands and results in the owning Task, including failures and checks
not run. A passing static check does not prove native discovery, invocation or
Hook enforcement.
