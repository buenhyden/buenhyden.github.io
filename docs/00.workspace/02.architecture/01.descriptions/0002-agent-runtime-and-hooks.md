---
title: "Multi-Provider Agent Runtime and Hook Architecture"
version: "1.0.2"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2026-12-31"
artifact_id: "WS-AD-0002"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# Multi-Provider Agent Runtime and Hook Architecture

## 문서 개요

### 목적과 독자

This description documents the architecture of the repository's multi-provider
agent runtime: the closed `.agents/` authority root, generated provider
projections for Claude, Codex, and Antigravity, the shared native-hook runtime,
and model/permission boundaries. It is written for maintainers,
`agent-runtime-engineer`, `architect`, and reviewers modifying provider
adapters, hooks, roles, or skills.

### 책임과 적용 범위

This document owns the structural view of the `A` (Actor/Runtime) layer and its
shared hook scripts under `scripts/ops/` and `scripts/lib/runtime/`. Normative
harness rules stay in [Agent Harness and Automation Policy](../../../../.agents/governance/harness.md),
write scopes in [Scopes](../../../../.agents/governance/scopes.md), and native
provider caveats in [`.claude/provider.md`](../../../../.claude/provider.md)
and [`.codex/provider.md`](../../../../.codex/provider.md).

## 내용 계약

### 입력과 전제

- One-way authority chain and provider admission rules live in
  [Agent Governance Architecture Policy](../../03.process/0005-architecture.md).
- Executable provider bindings live in
  [`hook-capability-registry.json`](../../../../.agents/governance/hook-capability-registry.json),
  [`model-routing-registry.json`](../../../../.agents/roles/model-routing-registry.json),
  and [`interaction-policy.json`](../../../../.agents/governance/interaction-policy.json).

### 본문과 규칙

#### 이해관계자와 관심사

| Stakeholder              | Primary Concerns                                                                            | Runtime Surface                                                               |
| :----------------------- | :------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------- |
| Repository operator      | Consistent safety refusals across providers, zero unapproved remote/secret actions          | Shared hook core, approval policy, provider settings                          |
| `agent-runtime-engineer` | Zero drift between canonical roles/skills and provider projections, bounded timeouts        | `scripts/setup/materialize-*.mjs`, `validate-agent-imports.mjs`, hook runtime |
| Session agents           | Deterministic entry routing, scoped write clarity, accurate working-root `AGENTS.md` lookup | Root `AGENTS.md`, `.agents/README.md`, `session-context` & `pre-edit` hooks   |
| Reviewers & auditors     | Clear distinction between static configuration parity and live native runtime evidence      | `runtime-coverage.md`, Task runtime receipts                                  |

#### 제어 평면 및 시스템 경계

Governance flows strictly in one direction from canonical workspace policies
and registries into generated provider outputs:

```mermaid
flowchart LR
  Source[".agents/ Closed 10-Member Authority + Registries"] --> Mat["Materializers (scripts/setup/materialize-*.mjs)"]
  Mat --> Claude[".claude/ (settings, agents, skill symlinks)"]
  Mat --> Codex[".codex/ (config, hooks, agents)"]
  Mat --> AGY[".agents/hooks.json + .agents/agents/"]

  Claude --> Core["Shared Hook Runtime (scripts/ops/agent-hook-runtime.mjs)"]
  Codex --> Core
  AGY --> AGYShim["scripts/ops/antigravity-hook.mjs"]
  AGYShim --> Core

  Core --> Decision{"Blocking Policy Check"}
  Decision -->|Violation or Transport Timeout| Deny["Deny / Block (Fail-Closed in Adapter)"]
  Decision -->|Allowed Write under Working Root| Context["Allow + Advisory AGENTS.md Chain"]
  Decision -->|Observation Event| Async["Background Capture (Non-Blocking)"]

  Source -.->|Verified by| Validator["validate-agent-imports.mjs"]
  Claude -.-> Validator
  Codex -.-> Validator
  AGY -.-> Validator
```

Diagram review note: syntax/source reviewed against `.agents/README.md`,
`.agents/governance/harness.md`, `.agents/governance/runtime-coverage.md`, and
`scripts/setup/materialize-agent-provider-adapters.mjs`.

Key boundaries:

- **Closed common root**: `.agents/` permits exactly 10 real members (`README.md`,
  `governance`, `roles`, `skills`, `knowledge`, `prompts`, `evaluations`,
  `hooks.json`, `agents`, `config`) and no symlinks. `validate-agent-imports.mjs`
  rejects extra or missing members (`SHARED_AUTHORITY_LAYOUT`).
- **Supported provider set**: Claude, Codex, and Antigravity only. Gemini CLI is
  not supported; adding another provider requires an ADR, contract, registry
  entries, validator coverage, and operator approval.
- **No project MCP bindings**: The repository ships no `.mcp.json` and defines
  no `mcp_servers` in `.codex/config.toml`; any MCP server visible in a session
  belongs to operator-owned user configuration.

#### 구성 요소와 인터페이스

| Component                                                                          | Responsibility                                                                                                     | Input / Output Interface                                              |
| :--------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------- |
| `.agents/{governance,roles,skills,knowledge,prompts,config}/`                      | Canonical policies, role contracts, skills, vocabulary, prompt contracts, runtime registries                       | Authored Markdown & JSON; consumed by sessions and materializers      |
| `scripts/setup/materialize-agent-provider-adapters.mjs`                            | Generates `.claude/`, `.codex/`, `.agents/hooks.json`, and `.agents/agents/` from registries                       | CLI `--provider <claude\|codex\|antigravity>` and `--check` mode      |
| `scripts/setup/materialize-skill-provider-links.mjs`                               | Maintains `.claude/skills/*` symlinks to canonical `.agents/skills/*`                                              | CLI `--check` parity verification                                     |
| `scripts/ops/agent-hook-runtime.mjs` + `scripts/lib/runtime/`                      | Shared hook engine: shell-call refusals, pre-edit write authority, session context, capture                        | JSON hook stdin (`<= HOOK_INPUT_MAX_BYTES`, 1 MiB) -> hook decision   |
| `scripts/ops/antigravity-hook.mjs`                                                 | Antigravity transport converting non-zero/timeout failures into explicit deny payloads                             | Invoked from `.agents/` as `node ../scripts/ops/antigravity-hook.mjs` |
| `scripts/ops/{admit-brief,session-capture,template-feedback,workspace-memory}.mjs` | Manual/hook helpers for brief admission, session capture, the weekly template report, and non-authoritative memory | Invoked by operators or observation hooks; never grants approval      |
| `scripts/validation/validate-agent-imports.mjs`                                    | Verifies layout, provider parity, timeout alignment, nested `AGENTS.md`/`CLAUDE.md` shims                          | Deterministic exit 0/non-zero static gate                             |

Delivery contract per capability in `hook-capability-registry.json`:

- `decision_sync` (`blocking`): awaited synchronously before tool execution;
  rejects protected shell shapes (secret paths, fetched-script pipes, Git config
  side doors, pushes to `main`/`dev`, destructive discards, `gh pr merge --admin`)
  and unauthorized writes by read-only roles.
- `context_sync`: awaited synchronously to inject session routing or applicable
  working-root `AGENTS.md` chains (`WRITE_ALLOWED` advisory context).
- `observation_async`: registered as background capture only; never blocks or
  restarts a turn.

#### 실행·수명주기 관점

1. **Session startup**: Provider loads root entry (`AGENTS.md` / `CLAUDE.md` /
   `.agents/`), runs `session-context` hook, and directs the agent to read the
   router, selected Skill, Role, and working-root `AGENTS.md`.
2. **Pre-tool interception**: Blocking hooks validate shell commands and edit
   targets before execution. Child adapters cancel stalled work at
   `ADAPTER_TRANSPORT_TIMEOUT_MS` (strictly below `native_timeout_s`).
3. **Subagent delegation**: Child roles inherit no hidden approval; read-only
   review roles run without write tools (or in read-only parent sessions on
   Codex, and read-only projections on Antigravity where role identity is absent).
4. **Adapter maintenance**: Any change to a Role, Skill, model class, or hook
   capability updates the canonical source, regenerates projections via the
   materializer, and passes `validate-agent-imports.mjs` and focused runtime tests.

#### 품질 속성 및 제약

- **Provider asymmetry transparency**: Antigravity has no `PermissionRequest`
  event, no prompt event, no role identity on tool hooks, and tier-only agent
  `model` fields (`inherit`/`flash`/`pro`); Codex subagents inherit parent
  permissions; Claude loads nested `CLAUDE.md` lazily only on read. Hooks
  mitigate working-root discovery gaps, while unverified native behaviors stay
  explicitly distinguished from static parity.
- **Fail-closed transport within adapter bounds**: Blocking adapters translate
  internal child timeouts or oversized stdin (> 1 MiB) into explicit denies.
  Past `native_timeout_s`, Claude sets `onFailure: "block"`, whereas Codex and
  Antigravity own timeout outcomes natively.
- **No autonomous restart loop**: `Stop` hooks record a turn only and never
  re-trigger work; the owning Task and operator remain the outer loop boundary.
- **No paid API dependency**: Repository automation calls no paid model SDK;
  account usage is reported as "not measured" rather than "zero cost".

## 적용과 확인

### 적용 방법

Consult this architecture before adding a Role, Skill, hook capability, timeout,
or provider integration. Follow the change workflow in
[Agent Harness and Automation Policy](../../../../.agents/governance/harness.md#change-workflow).

### 확인 기준

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/setup/materialize-agent-provider-adapters.mjs --provider claude --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider codex --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider antigravity --check
node scripts/setup/materialize-skill-provider-links.mjs --check
```

Static checks verify repository configuration parity; native provider discovery,
invocation, and hook enforcement require live Task receipts per
[Runtime Coverage Matrix](../../../../.agents/governance/runtime-coverage.md).

## 관계와 출처

### 관련 문서

- `requires`: [Agent Governance Architecture Policy](../../03.process/0005-architecture.md) — owns the authority chain and supported provider set.
- `requires`: [Agent Harness and Automation Policy](../../../../.agents/governance/harness.md) — owns harness lifecycle, shell-call refusals, and loop/cost boundaries.
- `requires`: [Runtime Entry Shim Contract](../../../../.agents/governance/runtime-entry.md) — owns root and working-root loading shims.
- `requires`: [Runtime Coverage Matrix](../../../../.agents/governance/runtime-coverage.md) — owns per-provider capability and evidence distinctions.
- `designs`: [Provider-Neutral Agent Authority with Generated Native Projections](../02.decisions/0001-provider-neutral-agent-authority.md) — records why projections are generated from `.agents/`.
- `related`: [Environment Policy](../../05.environment/0002-environment-charter.md) — states provider sandbox and permission boundaries.
- `related`: [Workspace Control Plane and Repository Topology](0001-workspace-control-plane.md) — situates the `A` layer in the six-layer model.

### 외부 근거

- [Antigravity Subagents Documentation](https://antigravity.google/docs/subagents) — describes Antigravity native subagent tier fields; grants no authority here.
