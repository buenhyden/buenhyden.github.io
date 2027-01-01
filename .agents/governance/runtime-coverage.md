---
title: "Runtime Coverage Matrix"
version: "2.2.1"
type: "governance/provider"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-01"
artifact_id: "GOV-PROVIDER-RUNTIME-COVERAGE-MATRIX"
scope:
  subject: "workspace"
  layer: "provider"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Runtime Coverage Matrix

## 문서 개요

### 목적과 독자

This file is the stable per-capability summary of what the three supported
native providers cover in this repository. It summarizes categories and owns
none of them: events, routes, roles and model bindings stay with the executable
registries named below.

### 책임과 적용 범위

It summarizes coverage per provider. The registries own event, model and Role
membership.

## 내용 계약

### 입력과 전제

The inputs are the hook registry, the model registry and the provider settings.

### 본문과 규칙

#### Coverage

| Capability                |                   Claude                    |                   Codex                   |                 Antigravity                  |
| :------------------------ | :-----------------------------------------: | :---------------------------------------: | :------------------------------------------: |
| Native root shim          |                     Yes                     |                    Yes                    | Session-context hook; native read unverified |
| Native role manifests     |                   Derived                   |                  Derived                  |          Derived (`.agents/agents`)          |
| Exact model binding       |               Registry-owned                |              Registry-owned               |                Registry-owned                |
| Configured hook transport |               Native adapter                |              Native adapter               |      `scripts/ops/antigravity-hook.mjs`      |
| Shared skills             | Rendered regular-file mirrors (no symlinks) | Native Skill root; invocation unverified  |       Native read of `.agents/skills`        |
| Shared policy             |               Native imports                |      Explicit read through root shim      |       Explicit read through root shim        |
| Working-root `AGENTS.md`  |     Lazy `CLAUDE.md` shim; hook context     | Git root to start directory; hook context |                 Hook context                 |

"Derived" is a repository property: the materializer and its parity checks
decide that each live Role has a projection for the provider. Acceptance, that
the installed provider read the manifest without rejecting it, is a runtime
property only the provider can answer. Acceptance was observed for each provider
before this repository's governance was copied from the private writing
repository; it is not evidence here until observed again and recorded in a Task
with the provider version.

Acceptance does not mean the Role was invoked, entitled, or trusted; those
remain separate evidence recorded in the active Task. A provider version bump
invalidates any recorded acceptance and nothing else.

This table describes repository configuration, not an execution receipt.
Parsing manifests and comparing projections do not prove account entitlement,
native discovery, invocation, or hook trust. Record those separately in the
active Task; unresolved required runtime evidence prevents completion. See
[Codex provider](../../.codex/provider.md) and
[Claude provider](../../.claude/provider.md) for their native discovery and
invocation evidence boundaries, and the [Harness Policy](harness.md) for the
known Antigravity gaps.

#### Automatic Capabilities

All three providers adopt the same shared capability set, except
`post-edit-check`: Antigravity's PostToolUse returns no context to the agent, so
its edits are checked at the commit hook and in CI. Capability names,
per-provider events, exact matchers, and blocking authority are owned by
[`hook-capability-registry.json`](hook-capability-registry.json) and bound in
`.claude/settings.json`, `.codex/hooks.json` and `.agents/hooks.json`. Read the
registry for the current bindings; this file does not restate them.

`allow` semantics are owned by [`0002-quality.md`](../../docs/00.workspace/04.quality/0002-quality.md).

Session context tells every provider to read the `AGENTS.md` of each working
root, and the nearer stage file, before reading or editing there; after a
`compact` or `resume` start it also asks for the router and the active Task. An
allowed pre-edit authority decision on Write, Edit, MultiEdit or apply_patch
under a working root returns advisory `hookSpecificOutput.additionalContext`
(diagnostic `WRITE_ALLOWED`) listing the applicable `AGENTS.md` chain, top
working root first. Root-only targets, denials and Bash calls carry no folder
rules. The loading gaps this covers are owned by
[the runtime entry contract](runtime-entry.md#working-root-loading). Context
delivered is not evidence that the agent read the file.

Local transport fixtures cover a killed child at the transport bound, nested
self-invocation rejection, native response shapes and bounded child-failure
conversion. These are local execution receipts, not proof of native invocation
or trust or that a provider honored a denial. A shorter provider timeout can
preempt a transport deadline.

#### Quality Boundaries

The proportional quality boundaries are owned by
[`0002-quality.md`](../../docs/00.workspace/04.quality/0002-quality.md). Provider Hook configuration does not own
or automatically run the documentation, build, or governance suites.

#### Runtime Boundary

Claude, Codex and Antigravity are the complete supported native-provider set.
Their model bindings are owned by `model-routing-registry.json`; their hook
capabilities are owned by `hook-capability-registry.json`. No other runtime
surface is supported.

This file is a stable category summary, not an event, route, role, or model
registry. Do not add copied membership tables here; use the executable
registries and native manifests linked above.

## 적용과 확인

### 적용 방법

Read [Coverage](#coverage) before claiming that a provider supports a capability.

### 확인 기준

Run the agent-import validator and the materializer check whenever this matrix
or a provider binding changes.

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/setup/materialize-agent-provider-adapters.mjs --provider claude --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider codex --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider antigravity --check
```

## 관계와 출처

### 관련 문서

- [Agent Governance Hub](../README.md)
- [Hook Capability Registry](hook-capability-registry.json)
- [Model Routing Registry](../roles/model-routing-registry.json)
- [Quality Policy](../../docs/00.workspace/04.quality/0002-quality.md)
- [Runtime Entry Shim Contract](runtime-entry.md)
- [Harness Policy](harness.md)

### 외부 근거

No external source applies.
