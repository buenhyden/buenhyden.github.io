---
title: "AGENTS — docs/99.templates"
version: "1.3.5"
type: "common/agents-entry"
status: "active"
owner: "agent-runtime-engineer"
updated: "2026-12-15"
---

# AGENTS.md — docs/99.templates

Agent entry for this stage. People read [README.md](README.md). The repository
entry [AGENTS.md](../../AGENTS.md), the [Stage 00 router](../../.agents/README.md)
and the [docs entry](../AGENTS.md) apply first; this file adds what is specific
to this stage.

## Scope

### Allowed Scope

The document Registry (`registry.json`), its schema and the canonical templates. Every governed document's shape, path, identity and lifecycle comes from here.

Metadata and Documentation scopes, as defined in [Scopes](../../.agents/governance/scopes.md). Work outside it needs its own approval.

### Instruction Precedence

Work in another working root follows that root's own `AGENTS.md`; the list is in
[Runtime entry](../../.agents/governance/runtime-entry.md). This file restates no policy and widens no
approval: a Role, Skill or path named here grants no approval, and the repository
[AGENTS.md](../../AGENTS.md) and the [Stage 00 router](../../.agents/README.md) stay above it.

## Workflow

### Intake

Read these policies first:

- [Documentation](../00.workspace/03.process/0003-documentation.md)
- [Document lifecycle](../00.workspace/03.process/0002-document-lifecycle.md)
- [Quality](../00.workspace/04.quality/0002-quality.md)

Read this file, and the nearer stage `AGENTS.md` when one exists, before changing
files here. Use these Roles and Skills; read a Skill's canonical `SKILL.md` before
using it.

Roles:

- [template-patcher](../../.agents/roles/template-patcher.md) — Claude [mirror](../../.claude/agents/template-patcher.md), Codex [projection](../../.codex/agents/template-patcher.toml)
- [doc-governor](../../.agents/roles/doc-governor.md) — Claude [mirror](../../.claude/agents/doc-governor.md), Codex [projection](../../.codex/agents/doc-governor.toml)
- [info-architect](../../.agents/roles/info-architect.md) — Claude [mirror](../../.claude/agents/info-architect.md), Codex [projection](../../.codex/agents/info-architect.toml)

Skills:

- [information-architecture](../../.agents/skills/information-architecture/SKILL.md) — Claude [link](../../.claude/skills/information-architecture)

### Execution

- The Registry is the only shape authority; change a profile and its template in the same change.
- A template keeps its placeholders and its Registry default `version`; never fill them with real values.

- Work inside the approved scope. The owning Task records execution, evidence
  and criterion decisions.

Execution, evidence and criterion decisions go to the owning Task under
[`docs/03.specs`](../../docs/03.specs/README.md). Shared workspace memory is
context, never evidence. Work that belongs to another working root is handed to
that root's Roles.

## Boundaries

### Authority

Stop and ask the operator when the work leaves the scope above, when an action
needs an approval that was not given, or when a required check fails and the fix
would leave that scope. Resume only on the operator's recorded answer.

### Secrets and External Effects

Push, merge, release and deployment need their owners' explicit approval, as the
[Approval policy](../00.workspace/04.quality/0003-approval.md) sets. Secrets stay in GitHub
Environments or untracked files and never enter a commit. Never fabricate
approvals, results or independent reviews.

## Verification

### Checks

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

### Reporting

Select the narrow checks the [Quality policy](../00.workspace/04.quality/0002-quality.md) names and record
the actual commands and results in the owning Task, including failures and checks
not run. A passing static check does not prove native discovery, invocation or
Hook enforcement.
