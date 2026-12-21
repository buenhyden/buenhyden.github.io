---
title: "Renewed Standalone Bilingual Editorial Blog Execution"
version: "1.1.0"
type: "sdlc/task"
status: "in-progress"
owner: "frontend-implementer"
updated: "2026-12-21"
artifact_id: "SPEC-0003-TSK-0001"
parent_ids: ["SPEC-0003-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "blog"
  layer: "product"
adoption: "Execution record opened on 2026-12-18 to track verified renewal implementation, script/test cleanup, and governance synchronization."
---

# Renewed Standalone Bilingual Editorial Blog Execution

## 문서 개요

### 목적과 독자

This Task records the execution log, verification evidence, criterion
decisions, and durable promotion receipt for
[SPEC-0003-PLAN-0001](../plan.md) (`WU-0001` through `WU-0004`).

### 책임과 적용 범위

This Task is the single authored record of local verification commands, exit
statuses, and promotion updates for `SPEC-0003`. It never fabricates remote
hosted CI or GitHub Pages deployment proof.

## 내용 계약

### 입력과 전제

- Parent Spec and Plan: [SPEC-0003](../spec.md) and
  [SPEC-0003-PLAN-0001](../plan.md).
- Operator explicitly authorized renewing the blog (`BLOG-1-CONTENT`,
  `BLOG-2-SEO-DEPLOY`, homepage P0/P1 review fixes), updating governance docs,
  pruning/aligning legacy scripts and tests without modifying the live web
  implementation, and completing unit commits, pull request, merge, branch
  cleanup, and `main` / `origin/main` synchronization.

### 본문과 규칙

#### Scope

##### Objective and Parent

Execute and verify `SPEC-0003-PLAN-0001-WU-0001`, `WU-0002`, `WU-0003`, and
`WU-0004` under [SPEC-0003-PLAN-0001](../plan.md) to deliver `SPEC-0003-AC-0001`
through `SPEC-0003-AC-0006`.

##### Inputs and Authority

- Base commit on `main`: `72019e8ee9` (`origin/main`).
- Approved write scope: full renewal implementation (`WU-0001`, `WU-0002` —
  frozen before `WU-0003`/`WU-0004`), `scripts/`, `tests/`, `.github/`,
  `docs/`, `.agents/`, `.claude/`, `.codex/`, `DESIGN.md`, `PRODUCT.md`, and
  root documentation/configuration files.

#### Execution Log

##### Work Performed

- `WU-0001` (completed on 2026-12-18): Isolated business assets into
  `../hy-business.web`, removed legacy `images/` and Hugo TOML configs,
  restructured `content/{topics,series,entries,pages}` and
  `config/{site,taxonomy,schemas,templates}`, built `src/generated/image-manifest.json`
  (38 `.avif`/`.webp` assets), and implemented sanitized bilingual Markdown
  loading and weighted search in `src/lib/content-loader.ts`.
- `WU-0002` (completed on 2026-12-18): Implemented clean Next.js 16 App Router
  consumer routes (`src/app/[locale]/...`, `/`, `not-found.tsx`) using vendored
  `@buenhyden/design-system`, bilingual SEO/AEO + escaped JSON-LD, pure static
  feeds/sitemap/search (`scripts/content/generate-static-seo-and-search.mjs`),
  CLS-safe `<BlogEditorialAdSlot />`, and homepage 3-plane parallax CSS,
  Topic Portal image/theme sync, CTA wrapping, `color-scheme`, and search input
  `aria-label` fixes.
- `WU-0003` (completed on 2026-12-18): Updated `.github/workflows/{ci,pages-build-deploy,validate-pages-contract}.yml`,
  `.github/scripts/validate-pages-workflow.{mjs,test.mjs}`, and
  `scripts/audit/verify-static-export.mjs`; removed 19 obsolete legacy script
  targets (`scripts/build/`, obsolete `scripts/validate/`, obsolete `scripts/lib/`),
  updated `validate-cross-links.mjs` / `repository-layout.mjs` /
  `provider-runtime-surface.mjs`, added `tests/unit/scripts-audit.unit.test.ts`
  (4 tests), strengthened `tests/e2e/static-export.spec.ts` (4/4 pass across
  `375px`, `768px`, `1440px`), and updated `scripts/` and `tests/` docs.
- `WU-0004` (completed on 2026-12-18): Retired superseded `SPEC-0001`,
  `DATA-0001`, `RUN-0023`, `PROD-ADR-0102`, and `PROD-ADR-0103` under
  `git-history-only` retention, authored `SPEC-0003`, updated
  `docs/{00.workspace,01.requirements,02.architecture,05.operations,99.templates}`,
  aligned `.agents/`, `.claude/`, `.codex/` and re-materialized all 30
  Claude/Codex/Antigravity provider adapters, deduplicated `DESIGN.md` and
  `PRODUCT.md`, and updated root files (removing obsolete `tailwind.config.ts`
  and stale `.gitignore` `/public/**/*.avif`/`.webp` rules).

##### Blockers and Decisions

- `rtk` CLI proxy is not installed in this Windows environment; raw workspace
  commands are executed and recorded directly per `RTK.md`.
- Next.js `next build --webpack` is used deterministically because Turbopack
  failed creating NTFS junction points for `shiki` inside the Windows sandbox.
- `validate-agent-imports.mjs` reports `[SKILL_PROVIDER_LINK]` on Windows
  checkouts when Git `core.symlinks` is disabled because `.claude/skills/*`
  symlinks check out as plain text pointer files; those symlink entries are
  preserved untouched for Linux CI.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria          | Work Unit                   | Method    | Input                                                    | Tool and Config                               | Command                                                                                                                                                                 | Exit | Result | Location                                                                                                   | Required | Resolves |
| -------------------------- | ----------------- | --------------------------- | --------- | -------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ---------------------------------------------------------------------------------------------------------- | -------- | -------- |
| SPEC-0003-TSK-0001-EV-0001 | SPEC-0003-AC-0001 | SPEC-0003-PLAN-0001-WU-0001 | automated | `bc60872f9d` (`config/`, `content/`)                     | Node 26, Vitest 5.1.2, AJV 8.20               | `npm run test:contracts && npm run validate:draft-guard:strict && npm run validate:boundary`                                                                            | 0    | PASS   | [content-and-boundary.contract.test.ts](../../../../tests/contracts/content-and-boundary.contract.test.ts) | true     | none     |
| SPEC-0003-TSK-0001-EV-0002 | SPEC-0003-AC-0002 | SPEC-0003-PLAN-0001-WU-0001 | automated | `96b4c2d1a0` (`src/`, `tests/unit/`)                     | TypeScript 6.0.3, ESLint 10.16, Vitest 5.1.2  | `npm run typecheck && npm run lint && npm run test:unit`                                                                                                                | 0    | PASS   | [content-loader.unit.test.ts](../../../../tests/unit/content-loader.unit.test.ts)                          | true     | none     |
| SPEC-0003-TSK-0001-EV-0003 | SPEC-0003-AC-0003 | SPEC-0003-PLAN-0001-WU-0002 | automated | `96b4c2d1a0` (full repo static export)                   | Next.js 16.5.1 (webpack), Node 26             | `npm run prebuild && npm run build && npm run verify:export`                                                                                                            | 0    | PASS   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)                             | true     | none     |
| SPEC-0003-TSK-0001-EV-0004 | SPEC-0003-AC-0004 | SPEC-0003-PLAN-0001-WU-0002 | automated | `05e08988af` (`./out/` @ `375/768/1440px`)               | Playwright 1.65.2 Chromium (`375/768/1440px`) | `npm run test:e2e`                                                                                                                                                      | 0    | PASS   | [static-export.spec.ts](../../../../tests/e2e/static-export.spec.ts)                                       | true     | none     |
| SPEC-0003-TSK-0001-EV-0005 | SPEC-0003-AC-0005 | SPEC-0003-PLAN-0001-WU-0003 | automated | `05e08988af` (`.github/workflows/*`)                     | Node 26 `node --test`                         | `npm run test:workflows`                                                                                                                                                | 0    | PASS   | [validate-pages-workflow.mjs](../../../../.github/scripts/validate-pages-workflow.mjs)                     | true     | none     |
| SPEC-0003-TSK-0001-EV-0006 | SPEC-0003-AC-0006 | SPEC-0003-PLAN-0001-WU-0004 | automated | `05e08988af` (`docs/`, `.agents/`, `scripts/`, `tests/`) | Stage 99 validators on Node 26                | `npm run validate:docs && node scripts/validation/audit-package-coherence.mjs --check && node scripts/validation/validate-cross-links.mjs && npm run validate:boundary` | 0    | PASS   | [validate-cross-links.mjs](../../../../scripts/validation/validate-cross-links.mjs)                        | true     | none     |
| SPEC-0003-TSK-0001-EV-0007 | SPEC-0003-AC-0003 | SPEC-0003-PLAN-0001-WU-0003 | automated | `c773b0a52a` (`main`, release 0.7.0)                     | GitHub Actions `pages-build-deploy.yml`, curl | Pages run 50582524573 (build, deploy, live identity); on 2026-12-21 `curl` of every `sitemap.xml` URL (63 of 63 returned 200)                                           | 0    | PASS   | [pages-build-deploy.yml](../../../../.github/workflows/pages-build-deploy.yml)                             | true     | none     |

##### Resolution Links

- All six required criteria (`SPEC-0003-AC-0001` through `SPEC-0003-AC-0006`)
  have passing local verification evidence (`EV-0001` through `EV-0006`, all
  exit `0`). No unresolved failure or NOT_RUN row remains.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------- | ------------- |
| SPEC-0003-AC-0001 | undecided | pending    | SPEC-0003-TSK-0001-EV-0001 | none     | none        | operator      | none          |
| SPEC-0003-AC-0002 | undecided | pending    | SPEC-0003-TSK-0001-EV-0002 | none     | none        | operator      | none          |
| SPEC-0003-AC-0003 | undecided | pending    | SPEC-0003-TSK-0001-EV-0003 | none     | none        | operator      | none          |
| SPEC-0003-AC-0004 | undecided | pending    | SPEC-0003-TSK-0001-EV-0004 | none     | none        | operator      | none          |
| SPEC-0003-AC-0005 | undecided | pending    | SPEC-0003-TSK-0001-EV-0005 | none     | none        | operator      | none          |
| SPEC-0003-AC-0006 | undecided | pending    | SPEC-0003-TSK-0001-EV-0006 | none     | none        | operator      | none          |

##### Remaining Conditions

- Operator acceptance of `SPEC-0003-AC-0001` through `SPEC-0003-AC-0006`. The
  hosted deployment is no longer open: `EV-0007` records it.

#### Handoff

##### Promotion Receipt

| Meaning                                                                                  | Owner                                                                                              | Disposition | Target                                                     | Consumer Update                                | Verification                                              | Accepted By | Residual                                                 |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------- | ---------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------- | ----------- | -------------------------------------------------------- |
| Bilingual editorial blog product requirements and route scope                            | [REQ-0006](../../../01.requirements/0006-full-blog-redesign-ia.md)                                 | promoted    | `REQ-0006`                                                 | `PRODUCT.md`, `docs/01.requirements/README.md` | `npm run validate:docs` (`findings=0`)                    | pending     | none                                                     |
| Renewed Next.js App Router and vendored design-system architecture                       | [PROD-AD-0006](../../../02.architecture/01.descriptions/0006-editorial-notebook-product.md)        | promoted    | `PROD-AD-0006`                                             | `DESIGN.md`, `docs/02.architecture/README.md`  | `npm run validate:docs` (`findings=0`)                    | pending     | none                                                     |
| Rendering, sanitization, search isolation, and self-contained Pages provenance decisions | [PROD-ADR-0081](../../../02.architecture/02.decisions/0081-current-site-identity-and-rendering.md) | promoted    | `PROD-ADR-0081`, `PROD-ADR-0067`                           | `docs/02.architecture/02.decisions/README.md`  | `npm run validate:docs` (`findings=0`)                    | pending     | none                                                     |
| Self-contained Pages build, export audit, and smoke verification procedure               | [RUN-0003](../../../05.operations/03.runbooks/0003-deploy.md)                                      | promoted    | `RUN-0003`                                                 | `.github/workflows/pages-build-deploy.yml`     | `npm run test:workflows` (17/17 PASS)                     | pending     | Hosted Pages run post-merge                              |
| Workspace paths, quality commands, approval boundaries, and maintenance rules            | [WS-PRJ-0001](../../../00.workspace/01.project/0001-workspace.md)                                  | promoted    | `WS-PRJ-0001`, `WS-QUA-0001`, `WS-QUA-0002`, `WS-QUA-0003` | `README.md`, `AGENTS.md`                       | `node scripts/validation/validate-cross-links.mjs` (PASS) | pending     | none                                                     |
| Agent scope boundaries, roles, and skills aligned to standalone blog                     | [.agents/governance/scopes.md](../../../../.agents/governance/scopes.md)                           | promoted    | `.agents/governance/scopes.md`                             | `.agents/`, `.claude/`, `.codex/`              | `npm run validate:boundary` (`findings=0`)                | pending     | Windows `.claude/skills/*` symlinks verified in Linux CI |

##### Next Owner

- `doc-governor` and `qa-engineer` complete final verification of `WU-0003` and
  `WU-0004`, then hand off to `devops-engineer` / operator for unit commits,
  pull request merge, and post-merge live Pages smoke check.

## 적용과 확인

### 적용 방법

각 작업 단위의 명령 실행 결과와 종료 코드를 `Results` 표에 기록하고, 실패 또는 미실행 항목은 `Resolves` 링크로 후속 PASS 증적과 연결한다.

### 확인 기준

모든 필수 기준(`SPEC-0003-AC-0001`~`SPEC-0003-AC-0006`)의 증적이 `PASS`로 기록되고 `audit-package-coherence.mjs --check`가 통과해야 한다.

## 관계와 출처

### 관련 문서

- implements: [SPEC-0003-PLAN-0001](../plan.md) — 상위 실행 계획 및 작업 단위
- verifies: [SPEC-0003](../spec.md) — 상위 명세 및 수용 기준

### 외부 근거

- 외부 근거 없음: 모든 실행 증적은 로컬 및 CI 명령 실행 결과로 직접 기록한다.
