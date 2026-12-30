---
title: "Dual-Lane Repository Intake and Non-Duplicating Tiered CI"
version: "1.0.1"
type: "governance/workspace-architecture-decision"
status: "accepted"
owner: "architect"
updated: "2026-12-30"
artifact_id: "WS-ADR-0003"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture decisions in PR #324 (2026-12-30)"
---

# Dual-Lane Repository Intake and Non-Duplicating Tiered CI

## 문서 개요

### 목적과 독자

This decision records why this repository enforces two strictly separated
change-intake lanes (SDLC site changes on `feature/* -> dev -> main` versus
content-only publication PRs on `publication/* -> main`) and assigns each QA
and delivery check to one non-duplicating CI tier. It is written for
maintainers, `architect`, `devops-engineer`, `devops-implementer`, and
reviewers changing branch rules or CI workflows.

### 책임과 적용 범위

This decision governs repository intake separation, condensed GitFlow promotion
gates, and CI tier ownership across `.husky/`, `.github/workflows/`, and
`scripts/lib/git/pr-review-triage.mjs`. Detailed branch protection settings stay
in [Git Policy](../../03.process/0004-git.md) and exact stage matrices stay in
[Quality Policy](../../04.quality/0002-quality.md#ci-gate-placement).

## 내용 계약

### 입력과 전제

- Intake lane definitions live in
  [Workspace Purpose and Boundary Policy](../../01.project/0001-workspace.md).
- Condensed GitFlow and Release Please rules live in
  [Git and Repository Governance Policy](../../03.process/0004-git.md).
- Approval boundaries for merges and publications live in
  [Approval and Protected Action Policy](../../04.quality/0003-approval.md).

### 본문과 규칙

#### 현재 맥락과 결정 동인

This repository serves two fundamentally different workflows on one public
codebase:

1. **Site engineering & redesign**: frequent code, styling, test, script, and
   governance changes authored here under SDLC controls.
2. **Content publication**: published bilingual posts and taxonomy updates
   arriving from the private `blog-data` repository (or `content/pages/`
   maintenance), requiring strict public-boundary review without SDLC Spec
   ceremony.

Running full Next.js builds and Playwright E2E suites on every local commit and
every `feature/* -> dev` integration PR wastes runner minutes and slows daily
iteration, while mixing site code into `publication/*` PRs blurs ownership and
risks bypassing SDLC review.

#### 검토한 대안

1. **Single trunk (`main` only) with full `quality:gate` on every PR**:
   Simplest branching, but every small docs or unit change pays full build +
   Playwright E2E cost, and feature integration cannot batch cleanly before a
   single Pages deploy and Release Please cycle.
2. **Unrestricted PR paths across both site and content**: Allow `publication/*`
   PRs to carry site code fixes alongside posts. Rejected because publication
   review roles (`publication-reviewer`, `content-package-auditor`,
   `public-boundary-guard`) are scoped to content and public-boundary checks,
   not SDLC application review.
3. **Dual-lane intake + condensed GitFlow + non-duplicating tiered CI
   (Chosen)**: Route site changes through `feature/* -> dev -> main`, isolate
   `publication/* -> main` to `content/**`, `public/images/content/**`, and
   `config/taxonomy/**` (enforced by `pr-review-triage.mjs`), and assign each
   check to one stage (Husky staged hygiene -> `dev` Fast Integration -> `main`
   Release/Promotion build & E2E -> `pages-build-deploy.yml` single rebuild +
   SHA-256 audit + post-deploy smoke).

#### 선택된 결정과 이유

Adopt **Option 3**: enforce dual-lane intake and path-routed non-duplicating CI
tiers with `pr-review-triage.mjs` and workflow contract tests.

Reasons:

- **Clear risk isolation**: Mixed site/content publication PRs fail immediately
  in the `changes` job before review begins; `publication/*` PRs skip only
  `@story-matrix` browser tests because their allowed paths cannot alter story
  scenes.
- **Fast iteration without weakening release proof**: `feature/* -> dev` runs
  only affected fast checks (`code`, `content_contracts`, `documents`), while
  `dev -> main` runs a single `next build`, `verify:export`, Playwright WCAG AA
  E2E, and `validate` without repeating `code`/`content_contracts` already
  proven on `dev`.
- **Verified coverage parity**: `npm run test:workflows` mechanically confirms
  that every tracked path capable of triggering `pages-build-deploy.yml` also
  triggers `release_verification` in `ci.yml` (except version-only Release
  Please PRs).

#### 긍정적·부정적 영향 및 후속 조치

**Positive impacts**:

- Lower CI latency on `feature/* -> dev` integration PRs and zero duplicate
  Next.js builds inside a single workflow run.
- Predictable solo-maintainer operations under Classic Branch Protection
  (`dev`: `ci`, `strict: true`; `main`: `validate` + `ci`, `strict: false`) and
  merge-commit provenance (`--merge`).

**Negative impacts and trade-offs**:

- `hotfix/*` and `publication/*` PRs that merge directly into `main` must be
  synced back to `dev` via a `chore/*` PR before the next `dev -> main`
  promotion (`git log --no-merges origin/dev..origin/main` must be empty).
- Triage path rules in `pr-review-triage.mjs`, `.github/labeler.yml`,
  `ci.yml`, and `pages-build-deploy.yml` must be updated together and verified
  by `test:workflows` and `pr-review-triage.unit.test.ts`.

**Follow-up actions**:

- Keep `pr-review-triage.mjs` defaulting unknown paths to code and site checks
  (fail-safe routing).
- Preserve `paths-ignore` alignment between `pages-build-deploy.yml` and
  `release_verification` through `npm run test:workflows`.

## 적용과 확인

### 적용 방법

Classify every change into Site Change or Publication PR before creating a
branch, and verify triage and workflow contracts whenever adding top-level
paths or modifying `.github/workflows/*.yml`.

### 확인 기준

```bash
npm run test:workflows
npm run test:unit -- tests/unit/pr-review-triage.unit.test.ts
```

## 관계와 출처

### 관련 문서

- `designs`: [Workspace Control Plane and Repository Topology](../01.descriptions/0001-workspace-control-plane.md) — maps the dual intake lanes into the workspace control plane.
- `designs`: [Condensed GitFlow, Tiered CI, and Release Delivery Architecture](../01.descriptions/0004-git-ci-and-release-delivery.md) — details the resulting Git, Husky, CI, Pages, and Release Please topology.
- `requires`: [Workspace Purpose and Boundary Policy](../../01.project/0001-workspace.md) — owns the dual-lane boundary and allowed publication paths.
- `requires`: [Git and Repository Governance Policy](../../03.process/0004-git.md) — owns branch roles, protection rules, and back-sync obligations.
- `requires`: [Quality and Verification Policy](../../04.quality/0002-quality.md) — owns the non-duplicating CI gate placement table.

### 외부 근거

No external standard mandates this intake and tiering model; invariants are
verified by `.github/scripts/validate-pages-workflow.mjs` and
`tests/unit/pr-review-triage.unit.test.ts`.
