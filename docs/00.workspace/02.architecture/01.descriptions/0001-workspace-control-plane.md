---
title: "Workspace Control Plane and Repository Topology"
version: "1.2.0"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2026-12-31"
artifact_id: "WS-AD-0001"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# Workspace Control Plane and Repository Topology

## 문서 개요

### 목적과 독자

This description documents the persistent control-plane structure of the
`buenhyden.github.io` workspace: its six-layer ownership model, repository root
topology, dual change-intake lanes, and public boundary. It is written for
maintainers, architects, `doc-governor`, and agents who change workspace
policies, repository roots, or delivery boundaries.

### 책임과 적용 범위

This document owns the persistent structural view of the repository control
plane across `docs/00.workspace/`, working roots, and intake lanes. Product
application routes and UI rendering belong to `WS-AD-0005`,
[`PRODUCT.md`](../../../../PRODUCT.md) and [`DESIGN.md`](../../../../DESIGN.md). Normative policy rules stay with
each linked owner under Stage 00 and `.agents/governance/`.

## 내용 계약

### 입력과 전제

- Repository purpose and root ownership are defined by
  [Workspace Purpose and Boundary Policy](../../01.project/0001-workspace.md).
- Layered authority and ADR criteria are defined by
  [Agent Governance Architecture Policy](../../03.process/0005-architecture.md).
- Working-root entry bindings are defined by
  [Runtime Entry Shim Contract](../../../../.agents/governance/runtime-entry.md).

### 본문과 규칙

#### 이해관계자와 관심사

| Stakeholder                  | Primary Concerns                                                                           | Control-Plane Surface                                          |
| :--------------------------- | :----------------------------------------------------------------------------------------- | :------------------------------------------------------------- |
| Repository operator          | Safe public delivery, explicit approval over merges/releases/secrets, zero private leakage | `docs/00.workspace/`, branch protection, PR merge & release UI |
| Site implementers & QA       | Clear root boundaries, predictable SDLC gates, fast feedback without noisy full-suite runs | `src/`, `config/`, `scripts/`, `tests/`, `docs/03.specs/`      |
| Content & publication review | Strict separation between site code and `blog-data` publications, schema safety            | `content/`, `public/images/content/`, `config/taxonomy/`       |
| Governance & runtime owners  | Single source of truth per layer, reproducible projections, deterministic validators       | `docs/99.templates/`, `.agents/`, `scripts/validation/`        |

#### 제어 평면 및 시스템 경계

The workspace separates semantic ownership into six layers (`W / P / R / A / I / T`)
so no rule is authored in two layers at once:

| Layer                  | Responsibility                                               | Canonical Root                                                            |
| :--------------------- | :----------------------------------------------------------- | :------------------------------------------------------------------------ |
| `W` Workspace          | Shared work policies, glossary, and workspace architecture   | `docs/00.workspace/`                                                      |
| `P` Current Product    | Durable site requirements, operations, product & design spec | `docs/01.requirements/`, `docs/05.operations/`, `PRODUCT.md`, `DESIGN.md` |
| `R` Request and Change | Open change contracts, plans, tasks, and unbuilt designs     | `docs/03.specs/`                                                          |
| `A` Actor and Runtime  | Agent entry, roles, skills, prompts, and provider adapters   | `.agents/`, `.claude/`, `.codex/`                                         |
| `I` Enforcement        | Static validators, hooks, tests, and GitHub Actions CI/CD    | `scripts/`, `tests/`, `.husky/`, `.github/`                               |
| `T` Document Form      | Profiles, schemas, templates, and stable identifier rules    | `docs/99.templates/`                                                      |

The workspace accepts two strictly separated intake lanes and excludes external
private products (`hy-business.web` assets such as `business-content/`,
`config/business/`, and `api/` are forbidden by `validate-repository-boundary.mjs`).

#### 구성 요소와 인터페이스

| Top-Level Root                    | Role in Workspace Topology                                                                                           | Owning Entry / Interface                                   |
| :-------------------------------- | :------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------- |
| `src/`                            | Next.js App Router static site application and `src/app/design-system.txt` generated stylesheet list                 | `src/AGENTS.md` + `CLAUDE.md` shim                         |
| `config/`                         | Typed site config (`site/`), taxonomy/DRP (`taxonomy/`), JSON schemas (`schemas/`), templates                        | Root `AGENTS.md`; validated by `validate:config-contracts` |
| `content/`                        | Published bilingual Markdown corpus (`entries/`, `topics/`, `series/`, `pages/`); no `AGENTS.md`                     | Publication Roles in `.agents/governance/scopes.md`        |
| `public/`                         | Static public assets (`images/`, `root-files/`, generated search/RSS/sitemap outputs)                                | Root `AGENTS.md`; audited by `verify:export`               |
| `scripts/`                        | Prebuild media/SEO/search generators, export audit, governance validators, hook runtime, setup                       | `scripts/AGENTS.md` + `CLAUDE.md` shim                     |
| `tests/`                          | Contract, unit, integration, and Playwright static-export E2E suites                                                 | `tests/AGENTS.md` + `CLAUDE.md` shim                       |
| `docs/`                           | Governed workspace policies (00), product requirements (01), specs with designs (03), ops (05), refs (90), form (99) | `docs/AGENTS.md` + per-stage `AGENTS.md`/`CLAUDE.md`       |
| `.agents/`, `.claude/`, `.codex/` | Canonical agent authority and thin native provider projections                                                       | Root `AGENTS.md`, `CLAUDE.md`, `.agents/README.md`         |
| `.github/`, `.husky/`             | Tiered CI, Pages delivery, Release Please, and local Git hygiene hooks                                               | `WS-PRC-0004`, `WS-QUA-0002`                               |
| `.workspace/` (ignored)           | Untracked local scratch surface; grants no authority and holds no Task evidence or secrets                           | `WS-PRJ-0001`, `WS-MNT-0001`                               |

Working roots with dedicated `AGENTS.md` and `@AGENTS.md` `CLAUDE.md` shims are
`src/`, `scripts/`, `tests/`, `docs/`, and documentation stages `01.requirements`,
`03.specs`, `05.operations`, `90.references`, and
`99.templates`. `content/` intentionally carries no `AGENTS.md` because the site
build ingests Markdown files under it as published content.

#### 실행·수명주기 관점

1. **Intake classification**: Every request is classified into either the Site
   Change SDLC lane or the Publication PR lane before edits begin.
2. **Scoped execution**: Site changes follow `WS-PRC-0001` with exclusive write
   ownership and Task-recorded evidence; publication PRs enter read-only review
   (`publication-reviewer`, `content-package-auditor`, `public-boundary-guard`)
   with no Spec package.
3. **Boundary enforcement**: Local hooks check staged hygiene, PR CI validates
   path boundaries and contracts, and `pages-build-deploy.yml` rebuilds and
   audits `./out/` before GitHub Pages deployment.
4. **End-of-run cleanup**: Ephemeral `.workspace/` artifacts are removed when a
   run finishes; retired Spec packages are deleted after durable meanings are
   promoted to `W`, `P`, or `T` owners.

The two lanes meet only at the operator's merge. A failed integration check returns
the change to its author, a publication pull request with other paths is split, and a
failed release check or review leaves the pull request unmerged.

<!-- DIAGRAM:START id="workspace-intake-lanes" type="process"
mermaid:
flowchart LR
  site["Site change<br/>feature/* branch"] ==> integration["Integration checks<br/>ci"]
  integration -.->|FAIL| site
  integration ==> dev["dev<br/>integration branch"]
  dev ==> release["Release checks<br/>ci, validate"]
  release ==> merge["Operator merge<br/>approved commit"]
  post["Publication PR<br/>publication/* branch"] ==> paths["Path check<br/>content paths only"]
  paths -.->|OTHER PATHS| post
  paths ==> review["Read-only review<br/>roles, boundary CI"]
  review ==> merge
  merge ==> main["main<br/>deployed branch"]
-->

![A site change passes the integration checks into dev and the release checks; a publication pull request passes the path check and a read-only review; the operator merges both into main](../03.diagrams/workspace-intake-lanes.svg)

<!-- DIAGRAM:END -->

Diagram review note: drawn, and compared with `WS-PRJ-0001`, `WS-PRC-0004`, `WS-QUA-0002`, and `scripts/lib/git/pr-review-triage.mjs`.

#### 품질 속성 및 제약

- **Single authority per layer**: Shared meanings live in one root; copies in
  another root are either generated projections or disallowed drift.
- **Public boundary isolation**: Drafts, personal paths, secrets, and separated
  `hy-business.web` roots are blocked by `validate:config-contracts`,
  `validate:boundary`, and `verify:export`.
- **No silent authority escalation**: Reading a policy, Skill, or `.workspace/`
  file never grants merge, release, deployment, or secret-handling approval.
- **Cross-platform reproducibility**: No personal absolute paths may be
  hardcoded in shared docs, scripts, or workflows; runtime pins stay locked to
  `.nvmrc` and `package-lock.json`.

## 적용과 확인

### 적용 방법

Use this description to locate the owning layer and intake lane before adding a
top-level folder, moving an ownership boundary, or introducing a new cross-cutting
check. Pair structural updates with an ADR under `../02.decisions/` when a
choice spans multiple future changes.

### 확인 기준

- Root topology, working-root `AGENTS.md` coverage, and boundary rules agree
  with `validate-agent-imports.mjs`, `validate-repository-boundary.mjs`, and
  `validate-cross-links.mjs`.
- Document shape and index parity pass `validate-document-profiles.mjs --check`
  and `validate-document-index-parity.mjs --architecture-description-directory docs/00.workspace/02.architecture/01.descriptions`.

## 관계와 출처

### 관련 문서

- `requires`: [Workspace Purpose and Boundary Policy](../../01.project/0001-workspace.md) — owns repository purpose, root table, and dual-lane boundary rules.
- `requires`: [Agent Governance Architecture Policy](../../03.process/0005-architecture.md) — owns the authority chain and ADR decision test.
- `requires`: [Workspace SDLC](../../03.process/0001-sdlc.md) — owns site-change phases and durable-meaning promotion targets.
- `designs`: [Dual-Lane Repository Intake and Non-Duplicating Tiered CI](../02.decisions/0003-dual-lane-intake-and-tiered-ci.md) — records the intake separation rationale.
- `related`: [Multi-Provider Agent Runtime and Hook Architecture](0002-agent-runtime-and-hooks.md) — details the `A`-layer runtime topology.
- `related`: [Registry-Driven Document Governance Architecture](0003-document-governance-and-registry.md) — details the `T`-layer registry and validators.
- `related`: [Condensed GitFlow, Tiered CI, and Release Delivery Architecture](0004-git-ci-and-release-delivery.md) — details the `I`-layer Git and CI/CD topology.
- `related`: [buenhyden.github.io Web Application, Routing, and Design System Architecture](0005-buenhyden-web-application.md) — details the implemented `src/` frontend and design-system baseline.
- `related`: [buenhyden.github.io Build-Time Content, Media, SEO, and Static Export Pipeline](0006-buenhyden-content-and-export-pipeline.md) — details the implemented `content/`/`config/`/`scripts/` build and static export pipeline.

### 외부 근거

No external standard overrides this repository topology; boundaries are enforced
by the repository's own validators under `scripts/validation/`.
