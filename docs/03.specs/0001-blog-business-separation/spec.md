---
title: "Separation of the Blog and the Business Site"
version: "0.3.0"
type: "sdlc/spec"
status: "in-review"
owner: "architect"
updated: "2026-12-16"
artifact_id: "SPEC-0001"
layer: "specs"
scope:
  subject: "site"
  layer: "product"
---

# Separation of the Blog and the Business Site

## 문서 개요

### 목적과 독자

This Spec states how the business site, which lives in this repository for an
interim period, leaves for its own private repository, and how this repository
returns to building the blog alone. It is written for the operator, who approves
it and makes the decisions it names, and for the `architect`, `devops-engineer`,
`frontend-implementer`, `backend-implementer` and `qa-engineer` Roles that carry
out its work units.

### 책임과 적용 범위

It owns the behaviour and acceptance of the separation: the boundary between
shared and business-only files while both sites live here, the move of the
business site, its deployment from the new repository, and the check that keeps
business files out of this repository afterwards. It does not change the blog's
product or design, and it does not decide how the business site is run after it
has moved.

## 내용 계약

### 입력과 전제

- The operator decided on 2026-12-15, in the private writing repository's
  SPEC-0180 (revision 1.9.0), that the business site moves into this
  repository with its keys and settings for the interim, and that the plan for
  separating the blog and the business site is written here as a Spec, a Plan
  and Tasks.
- The business site's current files in this repository are listed under
  [Inputs and Outputs](#inputs-and-outputs).
- The business site's product and design rules are recorded in
  [DATA-0001](../../90.references/03.data/0001-business-site-product-design/README.md).
- The name of the private repository is not chosen yet; WU-0001 asks the
  operator for it.
- The business site's first release from this repository (WU-0007) is the
  remaining work of the private writing repository's SPEC-0177, the business
  site's services and inquiry package. The operator cancelled SPEC-0177 on
  2026-12-15 and moved its remaining work here; SPEC-0177 is retired there.

### 본문과 규칙

#### Overview

Persistence: flow-forward-with-history. Promote durable meaning to its current
owner before closeout; then record the package in the Retired Package History
and delete its body rather than treating execution evidence as a permanent policy.

##### Goal

Separate the blog and the business site cleanly. The business site leaves this
repository for its own private repository, taking its pages, configuration,
business-only code, tests, deploy workflow and deploy environment. It uses the
code it shares with the blog from this repository at a pinned commit. This
repository then builds the blog only, and a check refuses business files from
then on.

No Stage 01 Requirement or Stage 02 decision in this repository covers the
business site; the operator's decision above is the upstream input.

##### Consumers

- The operator, who decides the repository name, creates the private repository
  and its protected environment, and starts each deployment.
- The Pages and business deploy workflows, and `npm run build`,
  `npm run build:business` and `npm run test:workflows`, which read the files
  this change moves or removes.
- The repository boundary check (`scripts/validation/validate-repository-boundary.mjs`)
  and the new refusing check this Spec adds.
- The documents that now describe the interim state: root `README.md`,
  `config/README.md`, `AGENTS.md`, `.agents/README.md`,
  `.agents/governance/scopes.md`, the workspace policy, glossary and approval
  policy, `PRODUCT.md`, `DESIGN.md` and DATA-0001.

#### Scope

##### In Scope

- The boundary while both sites live here: which files are shared and which are
  business-only, so that the blog build never needs a business-only file and
  the business build needs nothing from the blog beyond the shared files.
- Creating the private repository and moving the business-only files into it
  with fresh commits, without the history of this repository.
- Using the shared code from this repository at a pinned commit.
- Deploying the business site from the private repository, then retiring this
  repository's `business-site-deploy.yml` and its `business-site` Environment.
- Removing the business-only files and the business branches in shared code
  from this repository, adding the refusing check, and returning the interim
  documents to the blog only.
- The business site's first release before the move: publishing its cover and
  privacy page after the operator's review of the privacy text, and the
  operator's decision on whether the blog links to the business site. Changed
  2026-12-16 (operator): `https://buenhyden.pages.dev/` receives the business site
  only from its own repository after the separation; this repository's
  `business-site-deploy.yml` is not run.

##### Out of Scope

- Any change to the blog's pages, design or content, and any publication pull
  request. If the operator decides that the blog header links to the business
  site, that header change is its own change; WU-0007 records only the decision.
- The business site's pages, product and design after the move; its own
  repository owns them.
- The `blog-api` Worker in `api/` and its deployment; it stays in this
  repository and both sites keep using it.
- Making business pages public (`draft: false`) beyond the cover and the
  privacy page in WU-0007; later business pages are decided in the business
  site's own repository.
- Secret values. The token and account ID are set by the operator in a protected
  Environment and are never written to a file, log or document.

#### Behavior Contract

##### Inputs and Outputs

Business-only files in this repository during the interim:

| Path                                                                                   | Role                                                      |
| :------------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| `business-content/{_index,privacy}{,.en}.md`                                           | The business pages, all `draft: true` for now             |
| `config/business/{config,menus,params}.toml`                                           | The `business` site profile layer                         |
| `src/app/**/*.business.tsx`                                                            | Business routes, read only when `SITE_PROFILE=business`   |
| `src/lib/business/*`                                                                   | Business page loading and rendering                       |
| `scripts/build/generate-business-public.mjs`                                           | Business sitemap, robots and route table                  |
| `tests/unit/lib/business/`, `tests/unit/scripts/generate-business-public.unit.test.ts` | Business unit tests                                       |
| `.github/workflows/business-site-deploy.yml`                                           | Manual deploy from `main` to Cloudflare Pages `buenhyden` |

Shared files are everything the business build reads outside that list: the
screens, the contact form, the engagement API client, the configuration loader,
the content and Markdown libraries, the build runner and the package manifest.
The business branches inside shared files (`SITE_PROFILE` handling in
`next.config.ts`, `scripts/build/run-content-profile.mjs` and
`src/lib/config/site-config-loader.ts`, and the `build:business` script in
`package.json`) are shared files that carry business behaviour; they leave with
the cleanup in WU-0006.

Outputs: the private repository with the business-only files and its own deploy
workflow and Environment; a pinned commit of this repository recorded there; this
repository without business files; and the refusing check.

Invariants:

- The blog build and export do not change at any step.
- No business-only file is imported by a shared or blog file.
- No secret value enters any repository, document or log.

##### Failure Behavior

- WU-0003 does not start before the operator has named the private repository.
- If the business export built in the private repository differs from the last
  business export built here (file list, visible text, sitemap, robots or route
  table), the move stops and the difference is recorded in the Task.
- If a deployment from the private repository fails, this repository's business
  workflow and Environment stay in place until a later deployment succeeds.
- Creating or deleting a repository or an Environment, setting a secret and
  starting a deployment are protected actions; the operator performs or approves
  each one, and the Task records that decision.
- If removing a business file changes the blog export, the removal is reverted
  and the dependency is recorded as a boundary gap for WU-0002.
- The cover and the privacy page stay `draft: true` until the operator's review
  of the privacy text is recorded in the Task; a review that asks for changes
  keeps them unpublished until the revised text is reviewed.
- If the first deployment from this repository fails, the failure is recorded
  in the Task and nothing is retried without the operator.

#### Acceptance Criteria

##### Criteria

| Criterion         | Outcome                                                                                                                                                                                                                                                                                              | Required |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| SPEC-0001-AC-0001 | The private repository's name is recorded in this Spec from the operator's own answer before any file moves.                                                                                                                                                                                         | yes      |
| SPEC-0001-AC-0002 | While both sites live here, a blog build run with the business-only paths removed produces the same blog export as one run with them present.                                                                                                                                                        | yes      |
| SPEC-0001-AC-0003 | A check fails when a shared or blog file imports a business-only file, and passes on the current tree.                                                                                                                                                                                               | yes      |
| SPEC-0001-AC-0004 | The private repository holds the business-only files in commits made there, with no commit from this repository's history and no blog post under `content/`.                                                                                                                                         | yes      |
| SPEC-0001-AC-0005 | The private repository uses the shared code at one recorded full commit SHA of this repository, and its business export equals the last business export built here.                                                                                                                                  | yes      |
| SPEC-0001-AC-0006 | An operator-started deployment from the private repository, using its own protected Environment, serves the business cover at `https://buenhyden.pages.dev/`.                                                                                                                                        | yes      |
| SPEC-0001-AC-0007 | After AC-0006 is met, `business-site-deploy.yml` is removed from this repository and the operator has deleted its `business-site` Environment with the secret and variable.                                                                                                                          | yes      |
| SPEC-0001-AC-0008 | The business-only files and the business branches in shared files are removed from this repository, and the blog export is unchanged by the removal.                                                                                                                                                 | yes      |
| SPEC-0001-AC-0009 | A check in this repository, run in CI, fails on a tree that adds `business-content/`, `config/business/` or a `*.business.tsx` file and passes on the cleaned tree.                                                                                                                                  | yes      |
| SPEC-0001-AC-0010 | The documents that describe the interim state describe the blog only again, and DATA-0001 is retired.                                                                                                                                                                                                | yes      |
| SPEC-0001-AC-0011 | After the operator's review of the privacy text is recorded, the business cover and privacy page in both languages are `draft: false` and appear in the business export.                                                                                                                             | yes      |
| SPEC-0001-AC-0012 | An operator-started run of `business-site-deploy.yml` from this repository, using the protected `business-site` Environment, serves the cover and privacy page at `https://buenhyden.pages.dev/`. Not required since 2026-12-16 (operator): the business site is deployed only after the separation. | no       |
| SPEC-0001-AC-0013 | The operator's decision on whether the blog header links to the business site is recorded, and `PRODUCT.md` and DATA-0001 state the same rule.                                                                                                                                                       | yes      |

##### Verification Strategy

| Check ID           | Guarantee                                                            | Input                                                | Trust Boundary                            | Required When       | Evidence                                    |
| ------------------ | -------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------- | ------------------- | ------------------------------------------- |
| SPEC-0001-CHK-0001 | The blog export does not depend on business-only files               | Blog export with and without the business-only paths | Local build in a scratch copy             | WU-0002 and WU-0006 | Command, exit status and export comparison  |
| SPEC-0001-CHK-0002 | No shared or blog file imports a business-only file                  | `src/`, `scripts/`, `tests/` and the boundary list   | Local check in this repository            | WU-0002             | Check output on the tree and on a fixture   |
| SPEC-0001-CHK-0003 | The moved business site builds the same export                       | Last business export here and the new repository's   | Local builds of both repositories         | WU-0004             | File list, text, sitemap, robots and routes |
| SPEC-0001-CHK-0004 | The new repository carries no history of this one                    | `git log` of the new repository                      | Operator-owned private repository         | WU-0003             | Command output                              |
| SPEC-0001-CHK-0005 | The business site is served from a deployment of the new repository  | Workflow run and `https://buenhyden.pages.dev/`      | GitHub-hosted runner and Cloudflare Pages | WU-0005             | Run URL, commit and observed page           |
| SPEC-0001-CHK-0006 | Business files are refused afterwards                                | The cleaned tree and a fixture adding business paths | Local check and CI                        | WU-0006             | Check output and CI job                     |
| SPEC-0001-CHK-0007 | The documents keep their profiles, links and the repository boundary | Changed documents                                    | Local document checks                     | Every work unit     | Command output                              |
| SPEC-0001-CHK-0008 | The remaining workflows keep their contract                          | `.github/workflows/**`                               | Local workflow contract test              | WU-0005 and WU-0006 | `npm run test:workflows` output             |
| SPEC-0001-CHK-0009 | The business export carries the published cover and privacy page     | Business export before and after publishing          | Local build in this repository            | WU-0007             | Command, exit status and export comparison  |
| SPEC-0001-CHK-0010 | The business site is served from this repository's first deployment  | Workflow run and `https://buenhyden.pages.dev/`      | GitHub-hosted runner and Cloudflare Pages | WU-0007             | Run URL, commit and observed pages          |

## 적용과 확인

### 적용 방법

The operator reviews this Spec and its Plan. After approval the work units run
in the Plan's order, each recorded in the Task with its actual commands and
results.

### 확인 기준

Each required criterion needs a PASS Evidence row in the Task and the
operator's acceptance. A passing check is not acceptance, and this Spec's
`in-review` status grants no approval to start.

## 관계와 출처

### 관련 문서

- implements: [Plan](plan.md) — work units, order and checks for this Spec.
- verifies: [Task](01.tasks/tsk-0001-blog-business-separation.md) — execution and evidence.
- requires: [DATA-0001](../../90.references/03.data/0001-business-site-product-design/README.md) — the business site's product and design rules that move with it.
- requires: [Workspace policy](../../00.workspace/01.project/0001-workspace.md) — the interim business site and the two lanes of change.
- requires: [Approval policy](../../00.workspace/04.quality/0003-approval.md) — the protected actions this change needs.

### 외부 근거

No external source. The inputs are this repository's files, the operator's
decision recorded in the private writing repository's SPEC-0180 and the
remaining work of its retired SPEC-0177.
