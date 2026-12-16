---
title: "Separation of the Blog and the Business Site"
version: "0.3.0"
type: "sdlc/task"
status: "draft"
owner: "architect"
updated: "2026-12-16"
artifact_id: "SPEC-0001-TSK-0001"
parent_ids: ["SPEC-0001-PLAN-0001"]
layer: "specs"
lifecycle: "draft"
scope:
  subject: "site"
  layer: "product"
---

# Separation of the Blog and the Business Site

## 문서 개요

### 목적과 독자

This Task is the execution record of [SPEC-0001](../spec.md) under its
[Plan](../plan.md). It is written for the operator and the Roles that carry out
the work units, and for reviewers who check the evidence.

### 책임과 적용 범위

It is the single authored record of execution state, evidence and criterion
decisions for every work unit of SPEC-0001-PLAN-0001. Nothing has been executed
under it yet.

## 내용 계약

### 입력과 전제

The Spec and Plan are `in-review`. Work starts only after the operator approves
both; WU-0003 also needs the repository name from WU-0001.

### 본문과 규칙

#### Scope

##### Objective and Parent

Parent: SPEC-0001-PLAN-0001, work units WU-0001 to WU-0007, serving
SPEC-0001-AC-0001 to SPEC-0001-AC-0013. The Task releases the business site once
from this repository, moves it to its own private repository and returns this
repository to the blog only.

##### Inputs and Authority

- Input revision: SPEC-0001 and SPEC-0001-PLAN-0001 at version 0.2.0.
- Authority granted: none yet. The Spec and Plan await the operator's approval.
- Context, not evidence of this package: the private writing repository's
  SPEC-0180 WU-0012 recorded the interim move of the business site into this
  repository and these local results there: the business export here equals the
  previous one (22 files; same visible text, sitemap, robots and route table);
  the business unit tests pass (8); typecheck is clean; `test:workflows` passes
  (35). They were not run under this Task.

#### Execution Log

##### Work Performed

No work performed.

##### Blockers and Decisions

- Waiting for the operator's approval of SPEC-0001 and SPEC-0001-PLAN-0001.
- Waiting for the operator to name the private repository (WU-0001).
- Waiting for the operator's review of the privacy text and the cross-link
  decision (WU-0007).
- 2026-12-16, operator: `https://buenhyden.pages.dev/` is where the business
  site is deployed after the separation; no deployment from this repository
  before then, so SPEC-0001-AC-0012 is not required. The stale blog copy left on
  that project by the 2026-12-14 mirror (#13, removed by #14) is taken down by the
  operator in Cloudflare.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria          | Work Unit                   | Method      | Input                                               | Tool and Config | Command                                                          | Exit | Result  | Location  | Required | Resolves |
| -------------------------- | ----------------- | --------------------------- | ----------- | --------------------------------------------------- | --------------- | ---------------------------------------------------------------- | ---- | ------- | --------- | -------- | -------- |
| SPEC-0001-TSK-0001-EV-0001 | SPEC-0001-AC-0001 | SPEC-0001-PLAN-0001-WU-0001 | review      | The operator's answer                               | none            | none                                                             | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0002 | SPEC-0001-AC-0002 | SPEC-0001-PLAN-0001-WU-0002 | automated   | Blog export with and without business-only paths    | Node 26         | `npm run build`                                                  | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0003 | SPEC-0001-AC-0003 | SPEC-0001-PLAN-0001-WU-0002 | automated   | Current tree and a fixture                          | Node 26         | not yet written                                                  | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0004 | SPEC-0001-AC-0004 | SPEC-0001-PLAN-0001-WU-0003 | review      | The private repository's log                        | Git             | `git log --oneline`                                              | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0005 | SPEC-0001-AC-0005 | SPEC-0001-PLAN-0001-WU-0004 | automated   | Both business exports                               | Node 26         | `npm run build:business`                                         | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0006 | SPEC-0001-AC-0006 | SPEC-0001-PLAN-0001-WU-0005 | observation | Deploy run and the live site                        | GitHub Actions  | none                                                             | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0007 | SPEC-0001-AC-0007 | SPEC-0001-PLAN-0001-WU-0005 | review      | Workflows and Environments                          | Git             | none                                                             | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0008 | SPEC-0001-AC-0008 | SPEC-0001-PLAN-0001-WU-0006 | automated   | Blog export before and after                        | Node 26         | `npm run build`                                                  | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0009 | SPEC-0001-AC-0009 | SPEC-0001-PLAN-0001-WU-0006 | automated   | Cleaned tree and a fixture                          | Node 26         | not yet written                                                  | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0010 | SPEC-0001-AC-0010 | SPEC-0001-PLAN-0001-WU-0006 | automated   | Changed documents                                   | Node 26         | `node scripts/validation/validate-document-profiles.mjs --check` | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0011 | SPEC-0001-AC-0011 | SPEC-0001-PLAN-0001-WU-0007 | automated   | Business export before and after publishing         | Node 26         | `npm run build:business`                                         | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0012 | SPEC-0001-AC-0012 | SPEC-0001-PLAN-0001-WU-0007 | observation | Deploy run and the live site                        | GitHub Actions  | none                                                             | none | NOT_RUN | this Task | true     | none     |
| SPEC-0001-TSK-0001-EV-0013 | SPEC-0001-AC-0013 | SPEC-0001-PLAN-0001-WU-0007 | review      | The operator's decision, `PRODUCT.md` and DATA-0001 | none            | none                                                             | none | NOT_RUN | this Task | true     | none     |

No check has run under this Task.

##### Resolution Links

None yet.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent       | Acceptance   | Evidence                   | Decision                                                                                                                      | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------------ | ------------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0001-AC-0001 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0001 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0002 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0002 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0003 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0003 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0004 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0004 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0005 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0005 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0006 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0006 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0007 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0007 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0008 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0008 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0009 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0009 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0010 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0010 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0011 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0011 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0012 | not-required | not-required | SPEC-0001-TSK-0001-EV-0012 | operator 2026-12-16: "buenhyden.pages.dev는 블로그와 사업 페이지를 분리한 후, 사업 페이지를 배포할 곳이다"; no interim deploy | operator    | SPEC-0001-TSK-0001 | none          |
| SPEC-0001-AC-0013 | undecided    | pending      | SPEC-0001-TSK-0001-EV-0013 | none                                                                                                                          | none        | SPEC-0001-TSK-0001 | none          |

##### Remaining Conditions

Every check is not run and every criterion is pending; the operator owns the
approval to start, the decision in WU-0001 and the review, Environment values
and decision in WU-0007.

#### Handoff

##### Promotion Receipt

Not yet recorded. This Task is the final Task of the package and will carry the
receipt for every row of the Plan's Promotion Map.

##### Next Owner

The operator: approve or revise SPEC-0001 and its Plan, name the private
repository, review the privacy text, set the `business-site` Environment's
secret and variable, and decide whether the blog links to the business site.
Work resumes on those recorded answers.

## 적용과 확인

### 적용 방법

Record each work unit here as it runs, with its actual commands, exit status and
results, in the Plan's order.

### 확인 기준

The Task is completed when every required criterion has a PASS row, the
operator has accepted it and the promotion receipt is recorded.

## 관계와 출처

### 관련 문서

- implements: [Plan](../plan.md) — the work units this Task records.
- verifies: [SPEC-0001](../spec.md) — the criteria this Task's evidence serves.

### 외부 근거

No external source.
