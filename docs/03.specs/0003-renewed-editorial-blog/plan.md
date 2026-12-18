---
title: "Renewed Standalone Bilingual Editorial Blog Plan"
version: "1.0.0"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-18"
artifact_id: "SPEC-0003-PLAN-0001"
parent_ids: ["SPEC-0003"]
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Owner requested full spec, plan, task, script/test cleanup, and governance doc alignment for the renewed blog on 2026-12-18."
---

# Renewed Standalone Bilingual Editorial Blog Plan

## 문서 개요

### 목적과 독자

This Plan defines the work units, dependency order, verification plan, and
durable promotion targets for [SPEC-0003](spec.md). It is used by the
repository owner and implementation, QA, documentation, and DevOps Roles.

### 책임과 적용 범위

This Plan owns the breakdown between already-implemented site renewal units
(content/config/media, App Router/SEO/AdSense, homepage parallax/a11y) and the
documentation, script, test, and agent-surface alignment units that synchronize
all repository contracts with the live site without modifying the web
implementation.

## 내용 계약

### 입력과 전제

- Parent Spec: [SPEC-0003](spec.md).
- Implementation baseline: `src/`, `content/`, `public/`, `vendor/design-system/`,
  and `config/{site,taxonomy,schemas,templates}/` are frozen during the
  governance alignment pass so the verified web implementation stays unchanged.
- Durable owner targets exist under `docs/00.workspace/`,
  `docs/01.requirements/`, `docs/02.architecture/`, `docs/05.operations/`,
  `.agents/`, `DESIGN.md`, and `PRODUCT.md`.

### 본문과 규칙

#### Overview

##### Outcome

Deliver a verified standalone bilingual blog export (`./out/`) with clean
`scripts/` and `tests/`, zero broken cross-links, zero stale interim
business-site or Hugo references across `docs/`, `.agents/`, `.claude/`,
`.codex/`, and root files, and synchronized `main` / `origin/main` history.

##### Constraints

- Do not alter the live web implementation (`src/`, `content/`, `public/`,
  `vendor/`) during governance/script/test synchronization.
- Never fabricate approvals, test results, or hosted CI/Pages deploy outcomes.
- Keep all Stage 99 profile, index-parity, package-coherence, and repository
  boundary checks green before committing or opening pull requests.
- Follow `commitlint.config.ts` Conventional Commits rules on every commit.

#### Dependencies

##### Prerequisites

- Node.js `>=26` runtime and installed `node_modules` including vendored
  `@buenhyden/design-system`.
- Upstream Architecture and Operations contracts:
  [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md),
  [PROD-AD-0006](../../02.architecture/01.descriptions/0006-editorial-notebook-product.md),
  [PROD-ADR-0081](../../02.architecture/02.decisions/0081-current-site-identity-and-rendering.md),
  [RUN-0003](../../05.operations/03.runbooks/0003-deploy.md).

##### Shared Resources

- `docs/03.specs/README.md` and stage index READMEs are updated atomically with
  package retirement/addition so `validate-document-index-parity.mjs` never
  observes drift.
- `.agents/roles/model-routing-registry.json` feeds generated agent projections
  across `.agents/agents/`, `.claude/agents/`, and `.codex/agents/` via
  `scripts/setup/materialize-agent-provider-adapters.mjs`.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                                                                                                             | Depends On                  | Owner                                                             | Write Scope                                                                                                                                                           | Acceptance                                              | Checks                                                                                                                 |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| SPEC-0003-PLAN-0001-WU-0001 | Bilingual content, config SSOT, media manifest, and sanitized Markdown loader with partitioned search index                                                                         | none                        | [SPEC-0003-TSK-0001](01.tasks/tsk-0001-renewed-editorial-blog.md) | `content/**`, `config/**`, `public/images/**`, `src/lib/content-loader.ts`, `scripts/media/**`, `scripts/validate/validate-config-contracts.mjs`                      | SPEC-0003-AC-0001, SPEC-0003-AC-0002                    | SPEC-0003-PLAN-0001-CHK-0001, SPEC-0003-PLAN-0001-CHK-0002                                                             |
| SPEC-0003-PLAN-0001-WU-0002 | Next.js App Router consumer routes, bilingual SEO/AEO, static feeds, CLS-safe AdSense, 3-plane parallax CSS, and homepage QA fixes                                                  | SPEC-0003-PLAN-0001-WU-0001 | [SPEC-0003-TSK-0001](01.tasks/tsk-0001-renewed-editorial-blog.md) | `src/app/**`, `src/components/**`, `src/i18n/**`, `src/lib/**`, `scripts/content/**`, `scripts/audit/**`                                                              | SPEC-0003-AC-0003, SPEC-0003-AC-0004                    | SPEC-0003-PLAN-0001-CHK-0003, SPEC-0003-PLAN-0001-CHK-0004                                                             |
| SPEC-0003-PLAN-0001-WU-0003 | Self-contained CI/Pages workflows, workflow contract validator, legacy script pruning, and aligned contract/unit/E2E test suite                                                     | SPEC-0003-PLAN-0001-WU-0002 | [SPEC-0003-TSK-0001](01.tasks/tsk-0001-renewed-editorial-blog.md) | `.github/**`, `scripts/**`, `tests/**`, `package.json`, `vitest.config.ts`, `playwright.config.ts`                                                                    | SPEC-0003-AC-0003, SPEC-0003-AC-0004, SPEC-0003-AC-0005 | SPEC-0003-PLAN-0001-CHK-0001, SPEC-0003-PLAN-0001-CHK-0002, SPEC-0003-PLAN-0001-CHK-0004, SPEC-0003-PLAN-0001-CHK-0005 |
| SPEC-0003-PLAN-0001-WU-0004 | Governance docs (`docs/00..05`), Stage 03 spec retirement/creation, `.agents`/`.claude`/`.codex`, deduplicated `DESIGN.md`/`PRODUCT.md`, and root files synchronized with live site | SPEC-0003-PLAN-0001-WU-0003 | [SPEC-0003-TSK-0001](01.tasks/tsk-0001-renewed-editorial-blog.md) | `docs/**`, `.agents/**`, `.claude/**`, `.codex/**`, `DESIGN.md`, `PRODUCT.md`, `README.md`, `AGENTS.md`, `RTK.md`, `.gitignore`, `eslint.config.mjs`, `tsconfig.json` | SPEC-0003-AC-0006                                       | SPEC-0003-PLAN-0001-CHK-0006                                                                                           |

##### Dependency Edges

- `WU-0001` establishes the content/config contracts consumed by `WU-0002`.
- `WU-0002` establishes the live Next.js static export routes and UI surface
  verified by `WU-0003` (`scripts/audit/verify-static-export.mjs`, `tests/`).
- `WU-0003` cleans retired legacy scripts and stabilizes automated checks before
  `WU-0004` updates durable governance documents and cross-links.
- Reversion: each logical unit is committed separately on a feature branch,
  allowing clean `git revert` per commit without touching unrelated units.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                                                                                                           | Input                                                | Trust Boundary            | Required When        | Evidence                                                                                                                            |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-0003-PLAN-0001-CHK-0001 | Config/content schemas, tag registry, draft guard, and repository boundary pass cleanly.                                            | `config/`, `content/`, tracked files                 | Local / CI sandbox        | Before commit and PR | `npm run test:contracts`, `npm run validate:draft-guard:strict`, `npm run validate:boundary`                                        |
| SPEC-0003-PLAN-0001-CHK-0002 | TypeScript, ESLint, unit search/sanitization/JSON-LD/stream/AdSense tests pass.                                                     | `src/`, `tests/unit/`                                | Local / CI sandbox        | Before commit and PR | `npm run typecheck`, `npm run lint`, `npm run test:unit`                                                                            |
| SPEC-0003-PLAN-0001-CHK-0003 | Prebuild, static export build, and `./out` export audit succeed with zero broken links/images or leaks.                             | Full repository working tree                         | Local / CI sandbox        | Before commit and PR | `npm run prebuild`, `npm run build`, `npm run verify:export`                                                                        |
| SPEC-0003-PLAN-0001-CHK-0004 | Multi-viewport Playwright E2E verifies parallax, Topic Portals, CTA, `color-scheme`, a11y, redirects, and static feeds on `./out/`. | `./out/` on `127.0.0.1:4173`                         | Local / CI browser runner | Before PR and merge  | `npm run test:e2e`                                                                                                                  |
| SPEC-0003-PLAN-0001-CHK-0005 | Pages and CI workflows enforce zero-secret vendored builds and pinned official actions.                                             | `.github/workflows/*.yml`, `.github/scripts/*`       | Local / CI sandbox        | Before commit and PR | `npm run test:workflows`                                                                                                            |
| SPEC-0003-PLAN-0001-CHK-0006 | All Stage 99 document profiles, index parity, package coherence, and cross-links pass with zero findings.                           | `docs/`, `.agents/`, `scripts/`, `tests/`, root docs | Local / CI sandbox        | Before PR and merge  | `npm run validate:docs`, 5× `validate-document-index-parity.mjs`, `audit-package-coherence.mjs --check`, `validate-cross-links.mjs` |

##### Evidence Plan

- Run `CHK-0001`, `CHK-0002`, `CHK-0005`, and `CHK-0006` locally before creating
  unit commits.
- Run `CHK-0003` and `CHK-0004` against `./out/` before pushing and opening the
  pull request, recording actual commands and exit statuses in
  [SPEC-0003-TSK-0001](01.tasks/tsk-0001-renewed-editorial-blog.md).

#### Promotion Map

##### Durable Owners

| Meaning                                                                                  | Owner                                                                                           | Verification                                                     |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Bilingual editorial blog product requirements and route scope                            | [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md)                                 | `node scripts/validation/validate-document-profiles.mjs --check` |
| Renewed Next.js App Router and vendored design-system architecture                       | [PROD-AD-0006](../../02.architecture/01.descriptions/0006-editorial-notebook-product.md)        | `node scripts/validation/validate-document-profiles.mjs --check` |
| Rendering, sanitization, search isolation, and self-contained Pages provenance decisions | [PROD-ADR-0081](../../02.architecture/02.decisions/0081-current-site-identity-and-rendering.md) | `node scripts/validation/validate-document-profiles.mjs --check` |
| Self-contained Pages build, export audit, and smoke verification procedure               | [RUN-0003](../../05.operations/03.runbooks/0003-deploy.md)                                      | `npm run test:workflows`                                         |
| Workspace paths, quality commands, approval boundaries, and maintenance rules            | [WS-PRJ-0001](../../00.workspace/01.project/0001-workspace.md)                                  | `node scripts/validation/validate-cross-links.mjs`               |
| Agent scope boundaries, roles, and skills aligned to standalone blog                     | [.agents/governance/scopes.md](../../../.agents/governance/scopes.md)                           | `node scripts/validation/validate-repository-boundary.mjs`       |

##### Consumer Updates

- `DESIGN.md`, `PRODUCT.md`, `README.md`, `AGENTS.md`, `scripts/README.md`,
  `tests/README.md`, `.claude/`, and `.codex/` are updated in `WU-0004` and
  recorded in the Promotion Receipt of
  [SPEC-0003-TSK-0001](01.tasks/tsk-0001-renewed-editorial-blog.md).

## 적용과 확인

### 적용 방법

작업 단위 `WU-0001`~`WU-0004`는 의존성 순서대로 실행하며, 각 단위의 검증 결과를 단일 실행 기록인 [SPEC-0003-TSK-0001](01.tasks/tsk-0001-renewed-editorial-blog.md)에 누적한다.

### 확인 기준

`Selected Checks`의 6개 검증 항목이 모두 통과하고 `Durable Owners`의 모든 내구 문서가 최신 구현과 일치하면 병합 및 승격 조건을 충족한다.

## 관계와 출처

### 관련 문서

- implements: [SPEC-0003](spec.md) — 상위 명세 및 수용 기준
- implements: [SPEC-0003-TSK-0001](01.tasks/tsk-0001-renewed-editorial-blog.md) — 실행 기록, 검증 증적 및 승격 영수증
- designs: [PROD-AD-0006](../../02.architecture/01.descriptions/0006-editorial-notebook-product.md) — 제품 아키텍처 설명
- operates: [RUN-0003](../../05.operations/03.runbooks/0003-deploy.md) — 배포 절차 및 계약

### 외부 근거

- 외부 근거 없음: 작업 분해와 검증 기준은 저장소 내부 도구와 Stage 99 계약만 사용한다.
