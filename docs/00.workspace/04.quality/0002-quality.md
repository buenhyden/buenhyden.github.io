---
title: "Quality and Verification Policy"
version: "3.10.1"
type: "governance/workspace-quality-standard"
status: "active"
owner: "doc-governor"
updated: "2027-01-01"
artifact_id: "WS-QUA-0002"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# Quality and Verification Policy

## 문서 개요

### 목적과 독자

This policy selects which checks a change in this repository needs, where each
check runs and what counts as evidence. It is written for maintainers and agents
who change the site, review a publication pull request or claim a change is
done.

### 책임과 적용 범위

It owns check selection, review grades, CI placement and evidence rules. The
commands and their order are owned by the
[validation runbook](0001-validation.md); who may act is owned by the
[Approval Policy](0003-approval.md).

## 내용 계약

### 입력과 전제

The inputs are the changed paths, the root `package.json` scripts,
`.github/workflows/` and the governance checks in `scripts/validation/`.

### 본문과 규칙

#### 품질 속성과 위험 등급

##### Core Standards

- Claims match the live repository, the configured runtime and current
  evidence.
- Shared rules exist once; other files link to their owner.
- Inputs are validated at boundaries, failures are explicit, and secrets are
  never logged or committed.
- Changed behavior gets regression evidence at the lowest effective layer:
  unit, then integration, then browser.
- Generated artifacts (`src/generated/image-manifest.json`,
  `src/generated/story-manifest.json`, `src/app/design-system.txt`, static
  RSS/sitemap, and `public/search-index.{ko,en}.json`) reach a deterministic
  fixed point; a check never rewrites a tracked output.
- Formatting, lint, and design-system guard rules are owned by
  `.oxfmtrc.json`, `.oxlintrc.json` (including
  `@buenhyden/design-system/eslint-plugin`), `hy-ds-guard`, and
  `hy-ds-css --check`; this policy restates none of them.
- The public boundary holds on every build: no draft, private reference,
  secret or unpublished path reaches the static export.
- Accessibility, responsive layout and theme behavior are checked in the
  browser for any user-facing change, including redesign.
- Critical and high review findings are resolved before completion.

###### Review Evidence Grades

The review a change needs follows its risk. `scripts/lib/git/pr-review-triage.mjs`
surfaces the minimum Risk Tier and non-generated diff size (`XS~XL`) in the PR
Actions Summary, and the author confirms or raises the tier in
`.github/pull_request_template.md` (focusing human and agent review on semantic
design, logic, security, and maintainability rather than automated formatting or
lint). An unknown impact takes the higher tier.

| Risk   | Covers                                                                                                                                                      | Required review                                                                                                                                                          |
| :----- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Low    | Wording, navigation, records and tests whose impact the focused checks cover                                                                                | Author check: the focused checks pass on the exact revision, and the author records what ran and what did not                                                            |
| Medium | A behavior change to site code, a script, a validator or a runtime adapter whose impact reaches beyond the focused checks                                   | One review by a read-only agent in a fresh context, given the exact revision and criteria; every finding resolved or recorded                                            |
| High   | Permission, approval or authority; secrets or tokens; CI trust; destructive deletion; the public boundary; a publication pull request; Criterion Acceptance | The operator reviews the final diff, the criteria and at least one counterexample; a pull request comment names the reviewed revision and the merge records the approval |

An agent review is never recorded as a human approval, and an author check is
never recorded as an independent review. A review covers the revision it read;
a later fix is reviewed on its own diff.

##### Selected Quality Scenarios

A quality scenario names its source requirement, the stimulus, the environment,
the expected response and the measure, and links the check that proves it.
Typical scenarios here are page performance on a cold load, keyboard and screen
reader navigation, color contrast in both themes and the behavior of a page
whose post assets are missing.

#### 단계별 검증 매트릭스

##### Pre-task Check

Before editing, know the owning stage, scope and Task; inspect repository
status; confirm file ownership and protected-action boundaries; identify the
acceptance criteria, negative cases, rollback and required checks; and verify
dependencies and runtime versions instead of assuming them.

###### Local verification preflight

Record the exact command, working directory and available tools. A missing
tool blocks the affected check; report it as NOT_RUN and continue independent
work. A blocked check is neither PASS nor FAIL. `test:e2e` and `quality:gate`
are long-running and need the selection to be recorded before they run; do not
call a composing command to avoid that.

##### Risk-Based Gate Selection

| Change                                                                              | Minimum evidence                                                                                                                                                                                                                      |
| :---------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Documentation only                                                                  | Document profiles, cross-links, document index, Oxfmt                                                                                                                                                                                 |
| Agent or provider governance                                                        | Agent imports, document profiles, focused runtime tests                                                                                                                                                                               |
| Script or validator                                                                 | A failing test first, focused `test:unit` or `test:integration`                                                                                                                                                                       |
| Site code or redesign                                                               | Lint, typecheck, `test:unit`, `test:integration`, `build`, `verify:export`; `test:e2e` for UI                                                                                                                                         |
| Site configuration                                                                  | `validate:config-contracts`, `test:contracts`, `build`, `verify:export`                                                                                                                                                               |
| Publication pull request                                                            | `validate:config-contracts`, `validate:boundary`, `test:contracts`                                                                                                                                                                    |
| Workflow or CI change                                                               | `test:workflows`, least-privilege review and the secret boundary                                                                                                                                                                      |
| Security-sensitive                                                                  | Dependency audit, threat-boundary review, independent security review                                                                                                                                                                 |
| Dependency update                                                                   | Lint, typecheck, `test:contracts`, `test:unit`, `build`, `verify:export`; `test:e2e` for a framework or renderer                                                                                                                      |
| First-party package update (`@buenhyden/design-system`, `@buenhyden/design-tokens`) | The dependency update checks, `test:e2e`, the package check in GDE-0001, and a comparison with the live site: at least the home, archive and one entry page at 375 and 1440 px. A major version also runs the checks its Spec selects |
| Emergency fix                                                                       | Reproduction, the narrowest failing check now passing, and the deferred full gate with owner and date                                                                                                                                 |

`quality:gate` composes `lint`, `format:check`, `typecheck`, `validate:boundary`,
`validate:config-contracts`, `test:unit`, `test:integration`, `test:contracts`,
`test:workflows`, `build`, `verify:export`, and `test:e2e`. It is selected for
a shared contract, a cross-cutting change or a release candidate, not for every
change.

##### Quality Boundaries

1. **Pre-action**: the provider Hook loads context and enforces edit and
   permission authority before a protected action. A Hook `allow` never
   bypasses permission prompts or approval and is never verification evidence.
2. **Changed scope**: after a logical unit, run the focused check the changed
   surface owns.
3. **Integration**: before merge readiness, run the composed check the
   affected scopes need.

##### Check Classification and Inventory

| Class                                  | Checks                                                                                                                                                                                                                                                                                 |
| :------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fast agent preflight                   | `verify:fast` (`format:check`, `lint`, `typecheck`, `validate:boundary`, fast unit suite `--reporter=dot`)                                                                                                                                                                             |
| Static & workflow security             | `lint` (`oxlint`, `hy-ds-guard`, `hy-ds-css --check`), `format:check`, `typecheck`, SHA-256-pinned `gitleaks`, `zizmor --offline`, `actionlint` (`scripts/audit/run-security-scanners.mjs`)                                                                                            |
| Unit, integration, coverage & workflow | `test:unit`, `test:integration`, `test:coverage` (`@vitest/coverage-v8`), `check-diff-coverage.mjs` (80% PR diff line coverage), `test:contracts`, `test:workflows`                                                                                                                    |
| Dependency advisory gate               | `check-security-advisories.mjs --run` (`high`/`critical` or CVSS `>= 7.0` fail immediately with `automerge: false`; `low`/`moderate` preserve 7/14-day cooldown)                                                                                                                       |
| Content, copy and boundary             | `validate:config-contracts`, `validate:boundary`                                                                                                                                                                                                                                       |
| Prebuild and generated artifacts       | `prebuild` (`build:media`, `validate:config-contracts`, `generate:seo-search`), `ds:css` (`hy-ds-css src/app/design-system.txt src`)                                                                                                                                                   |
| Build and export audit                 | `build`, `verify:export` (`scripts/audit/verify-static-export.mjs`)                                                                                                                                                                                                                    |
| Browser E2E                            | `test:e2e` (`playwright test` on `./out/`)                                                                                                                                                                                                                                             |
| Governance documents                   | `scripts/validation/validate-document-profiles.mjs`, `validate-cross-links.mjs`, `validate-document-index-parity.mjs`, `validate-document-diagrams.mjs`, `audit-lifecycle-transitions.mjs`, `audit-metadata-revision.mjs`, `audit-package-coherence.mjs`, `validate-agent-imports.mjs` |

##### CI Gate Placement

Every QA and CI/CD stage owns a distinct responsibility aligned with the
condensed GitFlow model (`feature/* -> dev -> main`, `hotfix/* -> main`,
`publication/* -> main`) so checks are **never needlessly duplicated** across
stages:

| Stage                                                        | Trigger / Owner                                                                                                                      | Runs (Unique Responsibility)                                                                                                                                                                                                                                                                                                                                                                                                                                                | Intentionally Not Repeated                                                                                                                 |
| :----------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| Pre-commit                                                   | `.husky/pre-commit` (`feature/*`, `hotfix/*`)                                                                                        | Staged-only fast hygiene: global secret hook, Oxfmt check, staged Oxlint, staged lifecycle & metadata-revision audits                                                                                                                                                                                                                                                                                                                                                       | Full-repo boundary scan, `typecheck`, Vitest, Next.js build, Playwright E2E                                                                |
| Commit                                                       | `.husky/commit-msg`                                                                                                                  | Commitlint with the shared Conventional Commit contract (`<=75` chars)                                                                                                                                                                                                                                                                                                                                                                                                      | Code or test execution                                                                                                                     |
| Pre-push                                                     | `.husky/pre-push`                                                                                                                    | Operator global hook chain (secret scan) + local direct-push block on `main` / `dev`                                                                                                                                                                                                                                                                                                                                                                                        | Defers repo QA to PR CI                                                                                                                    |
| Every PR (Common Gate)                                       | `ci.yml` (`changes` + `commit_and_boundary` + `security_and_lint`); also reruns when the title, base branch or description is edited | `pr-review-triage.mjs` (path routing, diff size, minimum Risk Tier, `publication/*` path gate), `validate:boundary`, `format:check`, PR title Commitlint, commit range check (except promotions), plus `security_and_lint` (`gitleaks`, fork-safe `zizmor`, `actionlint`)                                                                                                                                                                                                   | Boundary, format, secret or workflow lint checks in any other job                                                                          |
| Integration PR (`PR -> dev`)                                 | `ci.yml` (Fast Integration Tier)                                                                                                     | Affected jobs only: `code` (`lint`, `typecheck`, single-pass `test:coverage` covering unit + integration + skill tests, 80% PR diff line coverage via `check-diff-coverage.mjs`; plus `test:workflows` when `.github/**` changed), `content_contracts` (`validate:config-contracts`, `test:contracts`; also when a runtime pin or a file compared with it changed), `documents` (profiles, cross-links, 5x index parity, package coherence, agent imports, lifecycle range) | `next build`, `test:e2e`, Pages deployment, `validate-pages-contract.yml`, separate redundant `test:unit`/`test:integration` runs          |
| Dependabot PR (`-> dev`)                                     | `ci.yml`                                                                                                                             | The affected jobs of the integration tier, plus `release_verification` when the site is affected, because no author builds the update locally                                                                                                                                                                                                                                                                                                                               | Pages deployment, `validate-pages-contract.yml`                                                                                            |
| Promotion PR (`dev -> main`)                                 | `ci.yml` (Release / Promotion Tier) + `validate-pages-contract.yml`                                                                  | `release_verification` when the site, its content, or a check, contract test or workflow that builds or tests them changed (single `npm run build` [auto `prebuild`], `verify:export`, `test:e2e` with `@axe-core/playwright` WCAG AA), the `documents` lifecycle range check, and `validate`                                                                                                                                                                               | `code` and `content_contracts`, which passed on `dev`; `release_verification` when only documents, validators, hooks or unit tests changed |
| Direct Production PR (`hotfix/*`, `publication/*` -> `main`) | `ci.yml` (Direct Production Tier) + `validate-pages-contract.yml`                                                                    | All affected path tiers (`commit_and_boundary`, `code`, `content_contracts`, `documents`, `release_verification`) plus `validate` because the branch bypasses `dev`. A `publication/*` PR leaves out the browser tests tagged `@story-matrix`: its paths cannot change the scenes of the story page                                                                                                                                                                         | Live CDN smoke (runs post-deploy), duplicate `test:workflows` in `code`                                                                    |
| Version-only PR (Release Please, against `dev`)              | `ci.yml`, decided by file content: `package.json` and the lockfile differ in the version alone                                       | Common gate and `documents`                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `code`, `content_contracts` and `release_verification`: the same tree passed them under its old number                                     |
| Main push (Production Delivery)                              | `pages-build-deploy.yml`                                                                                                             | Site-affecting pushes only (`paths-ignore` skips documents, governance, hooks, validators and tests; a manual run on `main` always deploys): single `npm run build` (auto `prebuild`) -> `verify:export`, hard-link refusal and SHA-256 audit, GitHub Pages deploy, live `smoke_post_deploy`. A running deployment is never cancelled                                                                                                                                       | `lint`, `typecheck`, Vitest, Playwright E2E, document audits                                                                               |
| Release                                                      | `release.yml` (`push -> main`, or a manual run on `main`)                                                                            | Tag and GitHub Release for an untagged version on `main`; version bump and `CHANGELOG.md` PR against `dev`                                                                                                                                                                                                                                                                                                                                                                  | Build or test repetition                                                                                                                   |
| Nightly Cron (Scheduled Security & Regression)               | `nightly-security-and-regression.yml` (daily `0 18 * * *` UTC / 03:00 KST, or manual `workflow_dispatch`)                            | `security_audit` (`check-security-advisories.mjs --run` enforcing 0-day `high`/`critical` failure, full-repo `gitleaks`, `zizmor`, `actionlint`) and `governance_and_regression` (`validate:boundary`, `validate:docs`, cross-links, diagrams, agent imports, metadata age report, `test:contracts`, `test:workflows`, live site HTTP 200 health checks)                                                                                                                    | Redundant Pages rebuild or deployment                                                                                                      |

`scripts/lib/git/pr-review-triage.mjs` owns which path reaches which job, and its
unit test lists the expected jobs per path. A path it does not know takes the
code and site checks. A contract test in `npm run test:workflows` confirms that
every tracked file that starts a deployment also selects `release_verification`;
a version-only change is the exception in the table above.
Jobs cache npm downloads only: a cache written by one pull
request cannot be read by the next, so build and browser caches cost more time
than they save.

Hosted-runner, read-only fork PR, and `github-pages` environment boundaries are
owned by [Environment Policy](../05.environment/0002-environment-charter.md#러너-및-시크릿-경계).
The final `ci` aggregator job requires `changes == 'success'` with an
`app_code` answer from the classifier, `commit_and_boundary == 'success'`,
`security_and_lint == 'success'`, and
every tiered job to be `'success'` or `'skipped'`, providing the required
status check `ci` on `dev` and pairing with `validate` on `main` (see
[Branch Protection Rules](../03.process/0004-git.md#branch-protection-rules)).
Description edits rerun the checks because a run that skips `ci` blocks the
merge, even after `ci` passed on the same commit. Reviews and later results
therefore go into pull request comments, which start no workflow. A local PASS
and a hosted PASS check different inputs and are not interchangeable.

###### Check-to-contract map

| Contract                            | Check                                                             |
| :---------------------------------- | :---------------------------------------------------------------- |
| Content, taxonomy and schemas       | `validate:config-contracts`, `test:contracts`                     |
| Public boundary and draft guard     | `validate:config-contracts`, `validate:boundary`, `verify:export` |
| Built static export and live parity | `verify:export`, `test:e2e`, `compare-export-trees.mjs`           |
| Document profiles and links         | `scripts/validation/*.mjs`                                        |
| Commit message                      | `commitlint.config.ts`                                            |

##### Stage Gate Check

Before advancing a lifecycle stage confirm that the stage owner and metadata
agree, exit criteria and trace links are present, required approval is
recorded, test evidence includes negative cases, rollback is valid and no
required check is failing or skipped.

##### Postflight Check

Before a completion, merge or release claim confirm that the requested scope is
satisfied, the diff holds no unrelated files, `git diff --check` and the
selected checks pass, generated outputs are current, the review
[Review Evidence Grades](#review-evidence-grades) requires is complete, and the
remaining approvals are stated.

#### 실패 처리 및 예외 기준

##### Retirement and placement

Keep one formatter and linter configuration and one command per check. Retire
a check only after naming the route by which its guarantee still holds. Do not
delete a failing test whose invariant is still required. Add checks only for
products that exist in this repository.

##### Evidence Rules

Record exact commands, exit status, salient counts and the commit when a check
is commit-bound. A fixture, checklist tick, stale CI run or earlier branch
result is not proof of the current tree. An earlier result is reused only when
its input, tool, configuration and environment are unchanged. A claim without
evidence is unverified, not a pass. Never change a test to hide an
implementation failure.

## 적용과 확인

### 적용 방법

Use the [Pre-task Check](#pre-task-check), select checks with
[Risk-Based Gate Selection](#risk-based-gate-selection) and finish with the
[Postflight Check](#postflight-check).

### 확인 기준

This policy selects checks rather than running them. Verifying it means
confirming the selection was applied: the checks the change's risk names ran
on the current tree, and their evidence is recorded in the Task or the pull
request.

## 관계와 출처

### 관련 문서

- `operates`: [Validation runbook](0001-validation.md) — exact local verification commands and order.
- `requires`: [Approval Policy](0003-approval.md) — approval classes, publication PR review roles, and acceptance boundary.
- `requires`: [SDLC](../03.process/0001-sdlc.md) — phase gates, change types, and Task evidence format.
- `requires`: [Git policy](../03.process/0004-git.md) — branch roles, protection checks, and merge rules.
- `requires`: [Environment policy](../05.environment/0002-environment-charter.md) — runtime pins, hosted runners, and secret boundaries.
- `related`: [Condensed GitFlow, Tiered CI, and Release Delivery Architecture](../02.architecture/01.descriptions/0004-git-ci-and-release-delivery.md) — architectural view of CI tiers and delivery gates.
- `related`: [Dual-Lane Repository Intake and Non-Duplicating Tiered CI](../02.architecture/02.decisions/0003-dual-lane-intake-and-tiered-ci.md) — ADR recording non-duplicating tier placement.

### 외부 근거

- [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
