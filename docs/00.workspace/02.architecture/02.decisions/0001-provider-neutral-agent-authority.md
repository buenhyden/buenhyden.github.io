---
title: "Provider-Neutral Agent Authority with Generated Native Projections"
version: "1.0.1"
type: "governance/workspace-architecture-decision"
status: "accepted"
owner: "architect"
updated: "2026-12-30"
artifact_id: "WS-ADR-0001"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture decisions in PR #324 (2026-12-30)"
---

# Provider-Neutral Agent Authority with Generated Native Projections

## 문서 개요

### 목적과 독자

This decision records why this repository maintains a single closed
provider-neutral authority under `.agents/` and generates thin native
projections for Claude, Codex, and Antigravity rather than authoring separate
per-provider rule sets. It is written for maintainers, `architect`,
`agent-runtime-engineer`, and reviewers evaluating agent runtime changes.

### 책임과 적용 범위

This decision governs the relationship between `.agents/` (canonical roles,
skills, policies, and registries) and provider-native surfaces (`.claude/`,
`.codex/`, `.agents/hooks.json`, `.agents/agents/`, and shared hook
transports). Individual hook bindings and model IDs remain owned by
[`hook-capability-registry.json`](../../../../.agents/governance/hook-capability-registry.json)
and [`model-routing-registry.json`](../../../../.agents/roles/model-routing-registry.json).

## 내용 계약

### 입력과 전제

- Supported providers are Claude, Codex, and Antigravity per
  [Agent Governance Architecture Policy](../../03.process/0005-architecture.md).
- Native loading and capability differences are summarized in
  [Runtime Coverage Matrix](../../../../.agents/governance/runtime-coverage.md).

### 본문과 규칙

#### 현재 맥락과 결정 동인

The repository is maintained across three native agent runtimes (Claude, Codex,
and Antigravity) with different manifest formats, hook event schemas, and
folder-entry loading rules. Without a single canonical authority:

- role boundaries, shell-call refusals, and skill procedures drift across
  providers;
- reviewers cannot tell which manifest owns a rule versus which file is a stale
  copy;
- adding or tightening a safety refusal requires error-prone manual edits in
  three formats.

#### 검토한 대안

1. **Single-provider lock-in**: Support only one provider (for example Claude
   only) and drop adapters for others. Rejected because daily maintenance uses
   Claude, Codex, and Antigravity interchangeably across tasks and machines.
2. **Hand-maintained parallel provider roots**: Author independent `.claude/`,
   `.codex/`, and `.agents/agents/` definitions synchronized by manual review.
   Rejected because parallel prose and hook timeouts inevitably diverge,
   creating silent safety gaps between sessions.
3. **Closed `.agents/` authority with generated native projections and shared
   hook core (Chosen)**: Keep all roles, skills, policies, and executable
   registries under `.agents/`, materialize provider manifests deterministically
   via `scripts/setup/materialize-agent-provider-adapters.mjs` and
   `materialize-skill-provider-links.mjs`, route all native hooks through
   `scripts/ops/agent-hook-runtime.mjs`, and enforce parity with
   `validate-agent-imports.mjs`.

#### 선택된 결정과 이유

Adopt **Option 3**: `.agents/` is a closed 10-member authority root, and all
provider-native manifests (`.claude/**`, `.codex/**`, `.agents/hooks.json`,
`.agents/agents/**`) are generated projections that never act as a second
policy store.

Reasons:

- **One-way authority chain**: Every safety rule, model semantic class, and
  timeout has one editable owner and deterministic derived projections.
- **Automated parity enforcement**: `validate-agent-imports.mjs` and
  `materialize-* --check` detect drift, timeout mismatch, or unapproved
  `.agents/` members before merge.
- **Shared fail-closed transport logic**: Shell-call refusals and pre-edit
  write authority live once under `scripts/ops/` and `scripts/lib/runtime/`,
  with thin provider shims (such as `scripts/ops/antigravity-hook.mjs`) handling
  only transport quirks.

#### 긍정적·부정적 영향 및 후속 조치

**Positive impacts**:

- Cross-provider rule updates happen in one canonical location and propagate
  reproducibly.
- New working roots (`AGENTS.md` + `@AGENTS.md` `CLAUDE.md` shims) stay
  mechanically synchronized across all three runtimes.

**Negative impacts and trade-offs**:

- Materialization (`--provider <claude|codex|antigravity>`) is required after
  editing registries, roles, or skills, adding one build step for governance
  changes.
- Provider-specific runtime limits (for example Antigravity lacking a
  `PermissionRequest` event or per-tool role identity, or tier-only `model`
  fields) remain exposed and must be documented honestly rather than hidden.

**Follow-up actions**:

- Run `validate-agent-imports.mjs` and `materialize-* --check` in the CI
  `documents` job whenever `.agents/`, `.claude/`, `.codex/`, or runtime
  scripts change.
- Record live native provider acceptance separately from static projection
  parity in the active Task when a provider version changes.

## 적용과 확인

### 적용 방법

Author role, skill, model, or hook changes only in `.agents/` and executable
registries, then regenerate native projections with
`scripts/setup/materialize-agent-provider-adapters.mjs` and verify with
`validate-agent-imports.mjs`.

### 확인 기준

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/setup/materialize-agent-provider-adapters.mjs --provider claude --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider codex --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider antigravity --check
```

## 관계와 출처

### 관련 문서

- `designs`: [Multi-Provider Agent Runtime and Hook Architecture](../01.descriptions/0002-agent-runtime-and-hooks.md) — describes the resulting runtime component structure.
- `requires`: [Agent Governance Architecture Policy](../../03.process/0005-architecture.md) — owns the one-way authority chain and provider admission test.
- `requires`: [Agent Harness and Automation Policy](../../../../.agents/governance/harness.md) — owns harness lifecycle, materialization workflow, and hook limits.
- `requires`: [Runtime Coverage Matrix](../../../../.agents/governance/runtime-coverage.md) — distinguishes static parity from live runtime evidence.

### 외부 근거

No external standard mandates this layout; provider-native loading constraints
are documented in `.claude/provider.md`, `.codex/provider.md`, and
[Antigravity Subagents Documentation](https://antigravity.google/docs/subagents).
