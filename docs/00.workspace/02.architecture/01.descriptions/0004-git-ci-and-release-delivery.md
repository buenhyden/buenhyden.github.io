---
title: "Condensed GitFlow, Tiered CI, and Release Delivery Architecture"
version: "1.1.0"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2026-12-31"
artifact_id: "WS-AD-0004"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# Condensed GitFlow, Tiered CI, and Release Delivery Architecture

## 문서 개요

### 목적과 독자

This description documents the `I` (Enforcement and Delivery) architecture that
moves changes from a local worktree to production GitHub Pages and versioned
GitHub Releases: condensed GitFlow branching, Husky local hooks, path-routed
tiered CI, branch protection, single-build Pages delivery, and Release Please.
It is written for maintainers, `devops-engineer`, `devops-implementer`,
`architect`, and agents working with Git, CI, or release workflows.

### 책임과 적용 범위

This document owns the structural view of local Git hooks (`.husky/`), CI/CD
workflows (`.github/workflows/`), and triage/validation routing
(`scripts/lib/git/pr-review-triage.mjs`). Normative branch/release rules stay
in [Git and Repository Governance Policy](../../03.process/0004-git.md), gate
selection in [Quality and Verification Policy](../../04.quality/0002-quality.md),
approval boundaries in [Approval Policy](../../04.quality/0003-approval.md),
and host runner/secret constraints in
[Environment Policy](../../05.environment/0002-environment-charter.md).

## 내용 계약

### 입력과 전제

- Branch roles, Classic Branch Protection settings, and Release Please rules
  live in [Git and Repository Governance Policy](../../03.process/0004-git.md).
- Non-duplicating stage responsibilities live in
  [Quality Policy — CI Gate Placement](../../04.quality/0002-quality.md#ci-gate-placement).
- Workflow invariants are verified by `npm run test:workflows`.

### 본문과 규칙

#### 이해관계자와 관심사

| Stakeholder          | Primary Concerns                                                                                   | Enforcement / Delivery Surface                                         |
| :------------------- | :------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------- |
| Repository operator  | Fast feedback on `dev`, full export/E2E proof before `main`, deterministic deploys, safe releases  | Branch protection, `ci.yml`, `pages-build-deploy.yml`, `release.yml`   |
| `devops-implementer` | Non-duplicating CI tiers, SHA-pinned third-party actions, zero-secret builds, contract-tested YAML | `.github/workflows/*.yml`, `.github/scripts/validate-pages-workflow.*` |
| Developers & agents  | Cross-platform local hooks, accurate commit/history provenance, clear failure attribution          | `.husky/*`, `commitlint.config.ts`, `pr-review-triage.mjs`             |
| Public blog visitors | Unbroken static HTML/assets, verified KO/EN isolation, zero drafts or private data in live output  | `verify:export`, `test:e2e`, artifact SHA-256 audit, post-deploy smoke |

#### 제어 평면 및 시스템 경계

Changes flow through condensed GitFlow (**develop on `feature/*`, integrate on
`dev`, deploy from `main`**), with direct production exceptions strictly scoped
to `hotfix/*` and `publication/*` followed by back-sync to `dev`.

```mermaid
flowchart LR
  Local["Local Worktree (.husky pre-commit / commit-msg / pre-push)"] --> Feat["PR: feature/* -> dev"]
  Feat --> FastCI{"ci.yml Fast Integration Tier (ci)"}
  FastCI -->|Fail| FixDev[Fix on feature/*]
  FixDev --> Feat
  FastCI -->|Pass + Review| Dev[Protected dev]

  Dev --> Promo["PR: dev -> main"]
  Hotfix["PR: hotfix/* or publication/* -> main"] --> ProdCI
  Promo --> ProdCI{"ci.yml Release/Direct Tier (ci + validate) + Operator Merge"}
  ProdCI -->|Fail or Unapproved| BlockMain[Block Merge to main]
  ProdCI -->|Pass + Approved| Main[Protected main]

  Main --> Deploy["pages-build-deploy.yml (Single Build -> SHA-256 Audit -> Pages Deploy -> Live Smoke)"]
  Main --> Release["release.yml (Tag Untaged Version / Open Version PR -> dev)"]
  Hotfix -.->|Post-Merge Sync| SyncDev["chore/* PR -> dev"]
  SyncDev --> Dev
```

Diagram review note: syntax/source reviewed against `WS-PRC-0004`, `WS-QUA-0002`,
`.husky/*`, `.github/workflows/{ci,pages-build-deploy,release,validate-pages-contract}.yml`.

Key trust and execution boundaries:

- **GitHub-hosted runners only**: Every workflow runs on `ubuntu-latest` with
  least-privilege `permissions` and full-SHA-pinned third-party actions.
- **Zero-secret build boundary**: Pull requests from forks or external actors
  run with read-only tokens and no secrets; only the Pages deployment job binds
  the `github-pages` environment. Package installation uses ephemeral read-only
  `github.token` (`NODE_AUTH_TOKEN`).
- **Merge-commit history preservation**: Classic Branch Protection on `dev`
  (`ci`, `strict: true`) and `main` (`validate`, `ci`, `strict: false`) disables
  squash/rebase and forbids deletion and force pushes so commit-bound Task
  citations (`<commit>:<path>`) remain valid.

#### 구성 요소와 인터페이스

| Component                                       | Trigger / Scope                                          | Unique Responsibility                                                                                                                                              |
| :---------------------------------------------- | :------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.husky/pre-commit`                             | Local commit (`npm run prepare` via `install-husky.mjs`) | Staged hygiene: global secret hook, Oxfmt check, staged Oxlint, staged lifecycle & metadata-revision audits                                                        |
| `.husky/commit-msg`                             | Local commit                                             | Conventional Commit validation (`<=75` chars) via `commitlint.config.ts` and `scripts/lib/git/commit-message-contract.mjs`                                         |
| `.husky/pre-merge-commit` & `pre-push`          | Local merge / push                                       | Merge hygiene, global secret hook chain, and local refusal of direct pushes to `main` or `dev`                                                                     |
| `scripts/lib/git/pr-review-triage.mjs`          | `ci.yml` `changes` job                                   | Classifies changed paths into CI tiers, computes diff size (`XS–XL`) & minimum Risk Tier, enforces `publication/*` paths                                           |
| `.github/workflows/ci.yml`                      | Pull requests (and metadata edits)                       | Runs Common Gate (`changes` + `commit_and_boundary`), affected tiered jobs (`code`, `content_contracts`, `documents`, `release_verification`), and `ci` aggregator |
| `.github/workflows/validate-pages-contract.yml` | PRs targeting `main`                                     | Provides the required `validate` check for workflow and Pages deployment contract integrity                                                                        |
| `.github/workflows/labeler.yml`                 | Pull requests                                            | Applies branch and path risk labels synchronized with `pr-review-triage.mjs` high-risk paths                                                                       |
| `.github/workflows/pages-build-deploy.yml`      | Site-affecting pushes to `main` / manual run             | Single `npm run build` (auto `prebuild`) -> `verify:export`, artifact boundary & SHA-256 audit, Pages deploy, live smoke                                           |
| `.github/workflows/release.yml`                 | Push to `main` / manual run on `main`                    | Release Please: opens/updates version + `CHANGELOG.md` PR against `dev`, and cuts tag + GitHub Release once version reaches `main`                                 |
| `.github/workflows/design-system-release.yml`   | Design-system update intake                              | Coordinates first-party design-system package checks within repository governance                                                                                  |

#### 실행·수명주기 관점

1. **Local development**: Developer creates `feature/<slug>` from updated `dev`,
   commits atomic Conventional Commits through Husky hooks, and opens a PR to `dev`.
2. **Integration (`PR -> dev`)**: `ci.yml` runs only the affected jobs of the
   Fast Integration Tier (`code`, `content_contracts`, `documents`). Dependabot
   PRs additionally run `release_verification` when the site is affected;
   Release Please version-only PRs run Common Gate and `documents` only.
3. **Promotion (`dev -> main`)**: Operator verifies
   `git log --no-merges origin/dev..origin/main` is empty, runs Release/Promotion
   Tier (`release_verification` single build + `verify:export` + Playwright E2E
   WCAG AA, lifecycle range check, and `validate`), and approves merge via
   `--merge --match-head-commit <sha>`.
4. **Direct production (`hotfix/*`, `publication/*` -> `main`)**: Runs all
   affected tiers plus `validate` (`publication/*` omits `@story-matrix` browser
   tests because its allowed paths cannot modify story scenes), then syncs back
   to `dev` via a `chore/*` PR.
5. **Production deploy & release**: A site-affecting push to `main` runs
   `pages-build-deploy.yml` without cancelling an in-flight deployment, while
   `release.yml` cuts the tag and GitHub Release for an untagged version on
   `main` or updates the next version PR against `dev`.

#### 품질 속성 및 제약

- **Zero redundant gate execution**: Each check has one primary stage owner
  (for example, `code` and `content_contracts` are not repeated on `dev -> main`
  promotions, and `pages-build-deploy.yml` does not repeat lint/unit/E2E suites).
- **Contract-tested triage & workflow parity**: `npm run test:workflows` verifies
  that every tracked file triggering a Pages deployment also triggers
  `release_verification` in `ci.yml` (except version-only Release Please PRs),
  and unit tests verify `.github/labeler.yml` matches `pr-review-triage.mjs`.
- **Single-build determinism**: `npm run build` invokes `prebuild` (`build:media`,
  `validate:config-contracts`, `generate:seo-search`) and `postbuild`
  (`set-export-html-lang.mjs`) once; `pages-build-deploy.yml` audits the exact
  artifact SHA-256 before deployment.
- **No silent merge bypass**: A skipped, neutral, cancelled, or pending required
  check is never a pass; PR review evidence lives in comments (which do not
  retrigger `ci.yml`) rather than editing PR descriptions after checks pass.

##### Decisions in force

| Decision                                                                                                                                                                          | Reason                                                                                                                                        | Rejected choice                                                                     | Revisit when                                                                                               |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- |
| Every deployment builds again from the exact approved commit. The build stops unless `git rev-parse HEAD` equals `BLOG_SOURCE_SHA`, and only the artifact of that run is deployed | A file name or an earlier successful run does not prove which source an artifact came from. A passed check may be reused; an artifact may not | Building from whatever a branch points at; deploying the artifact of an earlier run | A reviewed contract proves the source, the builder and the bytes of a reused artifact where it is consumed |

## 적용과 확인

### 적용 방법

Consult this architecture before editing `.husky/*`, `.github/workflows/*.yml`,
`scripts/lib/git/pr-review-triage.mjs`, or branch protection rules. Keep
triage routing, labeler rules, workflow contracts, and `WS-QUA-0002` synchronized
in one change.

### 확인 기준

```bash
npm run test:workflows
npm run test:unit -- tests/unit/pr-review-triage.unit.test.ts
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

- `requires`: [Git and Repository Governance Policy](../../03.process/0004-git.md) — owns branch roles, protection table, and Release Please contract.
- `requires`: [Quality and Verification Policy](../../04.quality/0002-quality.md) — owns CI gate placement and risk-based check selection.
- `requires`: [Approval and Protected Action Policy](../../04.quality/0003-approval.md) — owns merge, release, deployment, and protected-state approvals.
- `requires`: [Environment Policy](../../05.environment/0002-environment-charter.md) — owns Node/runtime pins, hosted runners, and secret boundaries.
- `designs`: [Dual-Lane Repository Intake and Non-Duplicating Tiered CI](../02.decisions/0003-dual-lane-intake-and-tiered-ci.md) — records why CI tiers avoid duplication across GitFlow stages.
- `operates`: [Git Workflow Runbook](../../03.process/0006-git-workflow.md) — provides step-by-step local Git, PR, release, and branch-protection checks.
- `related`: [Workspace Control Plane and Repository Topology](0001-workspace-control-plane.md) — situates the `I` layer in the six-layer model.

### 외부 근거

- [Release Please](https://github.com/googleapis/release-please/blob/main/README.md) — upstream version PR and tag automation behavior.
- [Security hardening for GitHub Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions) — baseline for SHA pinning and least-privilege workflow tokens.
