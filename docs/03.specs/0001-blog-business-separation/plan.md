---
title: "Separation of the Blog and the Business Site Plan"
version: "0.2.0"
type: "sdlc/plan"
status: "in-review"
owner: "architect"
updated: "2026-12-15"
artifact_id: "SPEC-0001-PLAN-0001"
parent_ids: ["SPEC-0001"]
layer: "specs"
scope:
  subject: "site"
  layer: "product"
---

# Separation of the Blog and the Business Site Plan

## 문서 개요

### 목적과 독자

This Plan orders the work that delivers [SPEC-0001](spec.md): the work units,
who carries each one, the checks that prove it and how each step is undone. It
is written for the operator and the Roles named in the Work Units table.

### 책임과 적용 범위

It owns the work breakdown, dependencies, verification plan, risks and promotion
targets of SPEC-0001. Execution state and results belong to the Task.

## 내용 계약

### 입력과 전제

The input is SPEC-0001 at this revision. No work unit starts before the operator
approves the Spec and this Plan. WU-0003 also needs the operator's answer to
WU-0001. WU-0007 also needs the operator's review of the privacy text and the
`business-site` Environment's secret `CLOUDFLARE_PAGES_TOKEN` and variable
`CLOUDFLARE_ACCOUNT_ID`, which the operator sets.

### 본문과 규칙

#### Overview

##### Outcome

The business site runs from its own private repository, using the shared code of
this repository at a pinned commit, and this repository builds the blog only,
with a check that refuses business files.

##### Constraints

- Creating the private repository and its Environment, setting the token and
  account ID, starting a deployment and deleting this repository's
  `business-site` Environment are protected actions under the
  [Approval policy](../../00.workspace/04.quality/0003-approval.md). The
  operator performs them; agents never read or write secret values.
- Until WU-0005 has an observed deployment from the private repository, this
  repository's business workflow stays the only way to deploy the business site.
- The business pages stay `draft: true` until WU-0007, which publishes the
  cover and the privacy page only after the operator's review of the privacy
  text is recorded; no other step makes a business page public.
- Code and page texts under the business paths are public while they are here.
  Moving them does not remove them from this repository's history.
- Deleting the `business-site` Environment cannot be undone; it happens last in
  WU-0005, after the new deployment is observed.

#### Dependencies

##### Prerequisites

- The interim business site files and the `build:business` script listed in the
  Spec, and the business build's local results recorded in the Task's inputs.
- The operator's GitHub account for the new repository and its Environment, and
  the Cloudflare Pages project `buenhyden`.
- `npm run build`, `npm run build:business`, `npm run test:workflows` and the
  document checks in this repository.

##### Shared Resources

- `package.json`, `next.config.ts`, `scripts/build/run-content-profile.mjs` and
  `src/lib/config/site-config-loader.ts` are written by WU-0002 and WU-0006; the
  `architect` integrates them.
- The Cloudflare Pages project `buenhyden` is deployed by this repository until
  WU-0005 switches it to the private repository; only one workflow deploys at a
  time.
- The interim documents are written by WU-0006 only, except that WU-0007 aligns
  `PRODUCT.md` and DATA-0001 with the operator's cross-link decision.
- `business-content/**` is written by WU-0007 before WU-0003 copies it; a later
  change there is carried into the private repository in WU-0004.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                                                       | Depends On                                               | Owner                                                     | Write Scope                                                                                                   | Acceptance                                              | Checks                                                                                                                 |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| SPEC-0001-PLAN-0001-WU-0001 | The operator names the private repository; the name is recorded in the Spec                                                   | none                                                     | [TSK-0001](01.tasks/tsk-0001-blog-business-separation.md) | `docs/03.specs/0001-blog-business-separation/**`                                                              | SPEC-0001-AC-0001                                       | SPEC-0001-PLAN-0001-CHK-0007                                                                                           |
| SPEC-0001-PLAN-0001-WU-0002 | Shared and business-only files are listed; the import check exists; the blog builds without business-only paths               | none                                                     | [TSK-0001](01.tasks/tsk-0001-blog-business-separation.md) | `scripts/validation/**`, `tests/**`, `src/**`, `scripts/build/**`, `next.config.ts`                           | SPEC-0001-AC-0002, SPEC-0001-AC-0003                    | SPEC-0001-PLAN-0001-CHK-0001, SPEC-0001-PLAN-0001-CHK-0002                                                             |
| SPEC-0001-PLAN-0001-WU-0003 | The private repository exists and holds the business-only files in fresh commits                                              | SPEC-0001-PLAN-0001-WU-0001, SPEC-0001-PLAN-0001-WU-0002 | [TSK-0001](01.tasks/tsk-0001-blog-business-separation.md) | The private repository only                                                                                   | SPEC-0001-AC-0004                                       | SPEC-0001-PLAN-0001-CHK-0004                                                                                           |
| SPEC-0001-PLAN-0001-WU-0004 | The private repository uses the shared code at a pinned commit and builds the same business export                            | SPEC-0001-PLAN-0001-WU-0003                              | [TSK-0001](01.tasks/tsk-0001-blog-business-separation.md) | The private repository only                                                                                   | SPEC-0001-AC-0005                                       | SPEC-0001-PLAN-0001-CHK-0003                                                                                           |
| SPEC-0001-PLAN-0001-WU-0005 | The business site deploys from the private repository; this repository's business workflow and Environment are retired        | SPEC-0001-PLAN-0001-WU-0004, SPEC-0001-PLAN-0001-WU-0007 | [TSK-0001](01.tasks/tsk-0001-blog-business-separation.md) | The private repository's workflows; `.github/workflows/business-site-deploy.yml`                              | SPEC-0001-AC-0006, SPEC-0001-AC-0007                    | SPEC-0001-PLAN-0001-CHK-0005, SPEC-0001-PLAN-0001-CHK-0008                                                             |
| SPEC-0001-PLAN-0001-WU-0006 | Business files and branches are removed here, the refusing check runs in CI and the interim documents describe the blog only  | SPEC-0001-PLAN-0001-WU-0005                              | [TSK-0001](01.tasks/tsk-0001-blog-business-separation.md) | Business paths, shared files with business branches, `scripts/validation/**`, `.github/**`, interim documents | SPEC-0001-AC-0008, SPEC-0001-AC-0009, SPEC-0001-AC-0010 | SPEC-0001-PLAN-0001-CHK-0001, SPEC-0001-PLAN-0001-CHK-0006, SPEC-0001-PLAN-0001-CHK-0007, SPEC-0001-PLAN-0001-CHK-0008 |
| SPEC-0001-PLAN-0001-WU-0007 | The business site's first release from this repository: cover and privacy page published, deployed and the cross-link decided | none                                                     | [TSK-0001](01.tasks/tsk-0001-blog-business-separation.md) | `business-content/**`, `PRODUCT.md`, DATA-0001, `docs/03.specs/0001-blog-business-separation/**`              | SPEC-0001-AC-0011, SPEC-0001-AC-0012, SPEC-0001-AC-0013 | SPEC-0001-PLAN-0001-CHK-0007, SPEC-0001-PLAN-0001-CHK-0009, SPEC-0001-PLAN-0001-CHK-0010                               |

##### Dependency Edges

WU-0001 and WU-0002 can run in parallel. WU-0003 waits for both, because files
move only after the boundary is proven and the repository has a name. WU-0004
waits for WU-0003, WU-0005 for WU-0004 and WU-0006 for WU-0005, so this
repository keeps a working business deployment until the new one is observed.

WU-0007 depends on nothing in this Plan, only on the operator's review of the
privacy text and the Environment's secret and variable, so it can run before the
move. WU-0003 and WU-0004 do not wait for it. WU-0005 waits for it, because
WU-0005 retires `business-site-deploy.yml` and the `business-site`
Environment that WU-0007 deploys with.

Reverting: WU-0002 reverts its own commits. WU-0003 and WU-0004 change only the
private repository, which the operator can delete. WU-0005 restores
`business-site-deploy.yml` from Git until the Environment is deleted; after that
the operator recreates the Environment. WU-0006 reverts its commits. WU-0007
reverts its commits, which sets the pages back to `draft: true`; the operator
then redeploys, or rolls back to the earlier deployment in Cloudflare Pages.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                                            | Input                                                | Trust Boundary                            | Required When       | Evidence                                    |
| ---------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------- | ------------------- | ------------------------------------------- |
| SPEC-0001-PLAN-0001-CHK-0001 | The blog export does not depend on business-only files               | Blog export with and without the business-only paths | Local build in a scratch copy             | WU-0002 and WU-0006 | Command, exit status and export comparison  |
| SPEC-0001-PLAN-0001-CHK-0002 | No shared or blog file imports a business-only file                  | `src/`, `scripts/`, `tests/` and the boundary list   | Local check in this repository            | WU-0002             | Check output on the tree and on a fixture   |
| SPEC-0001-PLAN-0001-CHK-0003 | The moved business site builds the same export                       | Last business export here and the new repository's   | Local builds of both repositories         | WU-0004             | File list, text, sitemap, robots and routes |
| SPEC-0001-PLAN-0001-CHK-0004 | The new repository carries no history of this one                    | `git log` of the new repository                      | Operator-owned private repository         | WU-0003             | Command output                              |
| SPEC-0001-PLAN-0001-CHK-0005 | The business site is served from a deployment of the new repository  | Workflow run and `https://buenhyden.pages.dev/`      | GitHub-hosted runner and Cloudflare Pages | WU-0005             | Run URL, commit and observed page           |
| SPEC-0001-PLAN-0001-CHK-0006 | Business files are refused afterwards                                | The cleaned tree and a fixture adding business paths | Local check and CI                        | WU-0006             | Check output and CI job                     |
| SPEC-0001-PLAN-0001-CHK-0007 | The documents keep their profiles, links and the repository boundary | Changed documents                                    | Local document checks                     | Every work unit     | Command output                              |
| SPEC-0001-PLAN-0001-CHK-0008 | The remaining workflows keep their contract                          | `.github/workflows/**`                               | Local workflow contract test              | WU-0005 and WU-0006 | `npm run test:workflows` output             |
| SPEC-0001-PLAN-0001-CHK-0009 | The business export carries the published cover and privacy page     | Business export before and after publishing          | Local build in this repository            | WU-0007             | Command, exit status and export comparison  |
| SPEC-0001-PLAN-0001-CHK-0010 | The business site is served from this repository's first deployment  | Workflow run and `https://buenhyden.pages.dev/`      | GitHub-hosted runner and Cloudflare Pages | WU-0007             | Run URL, commit and observed pages          |

##### Evidence Plan

Before each commit: the checks the work unit names plus CHK-0007 on changed
documents. Before a pull request: `npm run test:workflows` when `.github/`
changed. CHK-0005 runs once, after the operator starts the deployment, and
CHK-0010 once, after the operator starts the first deployment from this
repository. No check
is repeated only to fill a row; a later row names the earlier one in `Resolves`
when it replaces a failure.

#### Promotion Map

##### Durable Owners

| Meaning                                                         | Owner                                                               | Verification                                                                  |
| --------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| This repository builds the blog only and refuses business files | [Workspace policy](../../00.workspace/01.project/0001-workspace.md) | CHK-0006 and `node scripts/validation/validate-document-profiles.mjs --check` |
| Path ownership without business paths                           | [Scopes](../../../.agents/governance/scopes.md)                     | CHK-0007                                                                      |
| Whether the blog header links to the business site              | [PRODUCT.md](../../../PRODUCT.md)                                   | CHK-0007                                                                      |

##### Consumer Updates

WU-0006 updates root `README.md`, `config/README.md`, `AGENTS.md`,
`.agents/README.md`, `.agents/governance/scopes.md`, the workspace policy,
glossary and approval policy, and removes the interim pointers in `PRODUCT.md`
and `DESIGN.md`. The business site's product and design rules leave with it;
DATA-0001 is retired in the same change. The Task records the receipt.

## 적용과 확인

### 적용 방법

Run the work units in the order of the Dependency Edges after the operator has
approved the Spec and this Plan, recording each in the Task.

### 확인 기준

The Plan is met when every required criterion of SPEC-0001 has a PASS Evidence
row and the operator's acceptance in the Task, and the promotion receipt closes
every row above.

## 관계와 출처

### 관련 문서

- requires: [SPEC-0001](spec.md) — the behaviour and criteria this Plan delivers.
- verifies: [TSK-0001](01.tasks/tsk-0001-blog-business-separation.md) — the execution record.
- requires: [Approval policy](../../00.workspace/04.quality/0003-approval.md) — the protected actions in WU-0003 to WU-0005 and WU-0007.

### 외부 근거

No external source.
