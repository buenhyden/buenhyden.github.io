---
title: "Agent Governance Architecture Policy"
version: "2.4.0"
type: "governance/workspace-process-policy"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
artifact_id: "WS-PRC-0005"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# Agent Governance Architecture Policy

## 문서 개요

### 목적과 독자

This repository has one provider-neutral governance core with thin runtime
adapters and executable validators. The policy is written for maintainers,
architects and agents who change shared governance, provider adapters,
registries or architecture decisions.

### 책임과 적용 범위

It states the authority chain, canonical boundaries, design rules and the ADR
decision test across `docs/00.workspace/`, `.agents/`, the provider roots
(`.claude/`, `.codex/` and the Antigravity projections under `.agents/`) and
the validation scripts. Provider manifests and Hook bindings belong to
`.agents/` and the provider roots.

## 내용 계약

### 입력과 전제

- Stage 00 owns the shared work policies and the workspace architecture;
  `.agents/` owns agent execution contracts; Stage 99 owns document shapes.
- Exact native model bindings live only in
  [`model-routing-registry.json`](../../../.agents/roles/model-routing-registry.json).

### 본문과 규칙

#### 규범 규칙 표

Authority Chain:

```text
Stage 00 shared policy
  -> provider adapter contract
  -> native runtime manifest
  -> scripts/validation checks
  -> Stage 03 Task evidence
```

The chain is one-way. A provider file is never a second policy store, and a
generated manifest or fixture is never normative.

Canonical Boundaries:

- `docs/00.workspace/`: the shared work policies and the workspace
  architecture.
- `.agents/`: agent entry and routing, Roles, Skills, delegation, shared
  vocabulary, prompts and provider contracts.
- `docs/03.specs/`: the `design.md` of a package holds a structure that is not
  implemented yet. Durable product rules live in [`PRODUCT.md`](../../../PRODUCT.md),
  [`DESIGN.md`](../../../DESIGN.md), `config/{site,taxonomy,schemas}/` and
  [Stage 05](../../05.operations/README.md).
- `.claude/` and `.codex/`: native manifests and transport only.
- `.agents/hooks.json`, `.agents/agents/` and `scripts/ops/antigravity-hook.mjs`:
  Antigravity manifests and hook transport only.
- `scripts/validation/`: executable document and governance checks;
  `scripts/lib/<domain>/`: shared helpers.
- `scripts/ops/agent-hook-runtime.mjs` and `scripts/lib/runtime/`: the shared
  native-hook runtime.
- `.agents/evaluations/`: behavior evidence, never runtime authority.

Claude, Codex and Antigravity are the supported providers. Adding another needs
an architecture decision, a provider contract, registry membership, validator
coverage and the operator's approval.

Design Rules:

1. Keep shared behavior in Stage 00 or `.agents/governance/` and volatile
   provider bindings in the registries or native manifests.
2. Prefer a small closed catalog over overlapping rules or checks.
3. Each artifact has one semantic owner and one executable owner.
4. Generated outputs name their source and are reproducible.
5. A cross-provider change needs parity evidence for every supported provider.
6. Long-lived structure belongs to Architecture Descriptions and ADRs:
   workspace systems and the implemented `buenhyden.github.io` baseline under
   `docs/00.workspace/02.architecture/` (`WS-AD-####`, `WS-ADR-####`). Workspace
   and site take the same way: a design first, the baseline once it is built.
7. ADR supersession and retirement follow the
   [lifecycle policy](0002-document-lifecycle.md#retirement); an implemented
   design follows [architecture promotion](0002-document-lifecycle.md#architecture-promotion).
8. A design belongs to the package that builds it; the design system stays in
   `DESIGN.md`.

#### 상태 전이 및 승인 절차

Decision Test:

A Spec needs a `design.md` when the change settles at least one of these:

- the border of a component or the owner of an interface;
- the direction of a dependency;
- a technology or an outside dependency at a border;
- a trade-off between approved qualities;
- a new instruction surface, document kind or stage.

Otherwise the Spec answers `None:` with the reason. Nobody writes a design only
to fill the form.

A built decision becomes a `WS-ADR-####` when it changes several future changes,
provider support, a trust boundary, data ownership, the delivery topology or an
enduring compatibility contract;
[architecture promotion](0002-document-lifecycle.md#architecture-promotion) names
the other places. Review architecture changes independently before activation.

#### 예외 처리 및 만료 규칙

- The shared native-hook runtime under `scripts/ops/` and `scripts/lib/runtime/`
  is the one executable surface outside `scripts/validation/` that the
  providers call directly.

## 적용과 확인

### 적용 방법

1. Place shared rules in Stage 00 or `.agents/governance/` and exact model
   bindings in
   [`model-routing-registry.json`](../../../.agents/roles/model-routing-registry.json).
2. Regenerate and compare the provider projections whenever a Role or hook
   contract changes.
3. Obtain independent architecture review before activating a structural
   change.

### 확인 기준

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

- `requires`: [공통 에이전트 거버넌스](../../../.agents/README.md) — shared agent entry and routing hub.
- `requires`: [Agent Harness and Automation Policy](../../../.agents/governance/harness.md) — harness lifecycle and focused tests.
- `defines`: [작업 시스템 구조 안내](../02.architecture/README.md) — workspace architecture descriptions and ADRs.
- `related`: [Workspace Control Plane](../02.architecture/01.descriptions/0001-workspace-control-plane.md) — structural topology of the six-layer control plane.
- `related`: [Multi-Provider Agent Runtime and Hook Architecture](../02.architecture/01.descriptions/0002-agent-runtime-and-hooks.md) — structural view of `.agents/` and the three provider projections.
- `related`: [Provider-Neutral Agent Authority with Generated Native Projections](../02.architecture/02.decisions/0001-provider-neutral-agent-authority.md) — ADR recording generated projection authority.
- `related`: [buenhyden.github.io Web Application Architecture](../02.architecture/01.descriptions/0005-buenhyden-web-application.md) — persistent baseline frontend, routing, and design-system architecture.
- `related`: [buenhyden.github.io Content and Export Pipeline](../02.architecture/01.descriptions/0006-buenhyden-content-and-export-pipeline.md) — persistent baseline build-time content, media, SEO, and export pipeline.
- `related`: [문서 템플릿 안내](../../99.templates/README.md) — Stage 99 profiles and templates.

### 외부 근거

No external standard overrides this authority chain; provider membership is
enforced by `scripts/validation/validate-agent-imports.mjs` and
`scripts/lib/runtime/agent-runtime-catalog.mjs`.
