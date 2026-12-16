---
title: "Document Gate and Product Documents"
version: "1.0.0"
type: "sdlc/task"
status: "completed"
owner: "architect"
updated: "2026-12-16"
artifact_id: "SPEC-0002-TSK-0001"
parent_ids: ["SPEC-0002-PLAN-0001"]
layer: "specs"
lifecycle: "draft"
scope:
  subject: "site"
  layer: "workspace"
---

# Document Gate and Product Documents

## 문서 개요

### 목적과 독자

The execution record of [SPEC-0002](../spec.md), for the operator and the document-governance and devops maintainers.

### 책임과 적용 범위

It owns every work unit of SPEC-0002-PLAN-0001 and the decisions on SPEC-0002-AC-0001 to SPEC-0002-AC-0003.

## 내용 계약

### 입력과 전제

Not started. The operator approved the Spec and the Plan on 2026-12-16 ("approve both Specs and Plans").

### 본문과 규칙

#### Scope

##### Objective and Parent

It carries out [SPEC-0002-PLAN-0001](../plan.md), work units WU-0001 to WU-0003, for criteria SPEC-0002-AC-0001 to SPEC-0002-AC-0003.

##### Inputs and Authority

Input: SPEC-0002 0.1.0 and its Plan 0.1.0, measured on `main` `5d70b905f2`. Authority: the operator's approval of the Spec and Plan, 2026-12-16; pushes and merges each need the operator's approval. Relied on: the operator's decisions of 2026-12-16 that this repository carries `blog-data`'s documentation governance and that the product documents move here after both P17s.

#### Execution Log

##### Work Performed

2026-12-16, WU-0001 on branch `ci/spec-0002-wu1-document-gate`: `ci.yml` gains the job `Document gate`, selected with the code checks and required by `ci`. It runs document profiles, index parity for Stages 01, 02 (descriptions and decisions), 03 and 05, package coherence, agent imports, the repository boundary, lifecycle transitions over the pull request's range, and cross-links. Cross-links exits 3 here because its historical public-link part needs private classification pins this repository does not hold; the job accepts 3 and fails on any broken link (exit 1). Locally on `main` `0c244ba2c1`: every validator passes; agent imports reports only Windows Skill links not materialised in this checkout.

2026-12-16, WU-0002 on branch `docs/spec-0002-wu2-product-docs`: the nine product documents arrive from the private source repository at their paths: REQ-0006, the architecture description 0006, the decisions 0006, 0067, 0081, 0102 and 0103, and RUN-0003 and RUN-0023. This repository's Registry has only product architecture profiles, so AD-0006 becomes PROD-AD-0006 and ADR-0006, ADR-0067 and ADR-0081 become PROD-ADR-0006, PROD-ADR-0067 and PROD-ADR-0081, with the same numbers and the product types. Their text moves into the product sections (문서 개요, 내용 계약 with 설계 대상과 제품 경계, 컴포넌트 및 데이터 흐름, 배포·운영 토폴로지 and 지속 운영 문서 승격 계획 for the description, and 개발 맥락과 제약, 검토한 기술 대안, 선택과 근거 and 운영 영향 및 이관 대상 for the decisions, then 적용과 확인 and 관계와 출처) without new decisions; the description's promotion plan cites the owners REQ-0006 already names. Sentences that named the private writing workspace's roots or tools now name it neutrally, its web app, configuration and API paths become this repository's paths, and `scope.subject` becomes `site`. Links to documents that stay in the private source repository (AD-0001, AD-0007, ADR-0002, ADR-0093, WS-AD-0008, REQ-0008, RUN-0002, POL-0003) become plain IDs; the stage indexes list the nine documents, and `api/README.md` now links RUN-0023. Each moved document's version rises by a minor step.

On the operator's decisions of 2026-12-16 ("approve options (1) to (3), keeping api/README.md, and the AC-0002 wording change"): PROD-AD-0006 and PROD-ADR-0006, 0067 and 0081 carry an `adoption` line naming their source identity and version and this move; RUN-0003 now describes this repository's own deploy (`pages-build-deploy.yml`) instead of the former cross-repository dispatch; PROD-AD-0006 describes the current topology and records the engagement API as deployed on 2026-12-15; REQ-0006 links the moved documents and names the tests that cover its modules here. The nine documents enter in their entry state in one commit and take their current status in the next, so the lifecycle gate records each step. SPEC-0002-AC-0002 now reads "with their numbers": architecture documents take the `PROD-` prefix this repository's Registry requires.

2026-12-16, WU-0003 in the source repository: its pull request #1587 (`6a802138f6`) recorded the nine moved documents in its history owners, removed them and its copies of `PRODUCT.md` and `DESIGN.md`, and repointed its references; its CI passed in full.

##### Blockers and Decisions

- 2026-12-16: the operator approved SPEC-0002 and SPEC-0002-PLAN-0001 ("approve both Specs and Plans").

#### Verification Evidence

##### Results

| Evidence ID                | Criteria          | Work Unit                   | Method      | Input                                                         | Tool and Config                           | Command                                                                                    | Exit | Result  | Location                            | Required | Resolves                   |
| -------------------------- | ----------------- | --------------------------- | ----------- | ------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------ | ---- | ------- | ----------------------------------- | -------- | -------------------------- |
| SPEC-0002-TSK-0001-EV-0001 | SPEC-0002-AC-0001 | SPEC-0002-PLAN-0001-WU-0001 | observation | No work unit has started                                      | none                                      | none                                                                                       | none | NOT_RUN | [Blockers](#blockers-and-decisions) | true     | none                       |
| SPEC-0002-TSK-0001-EV-0002 | SPEC-0002-AC-0001 | SPEC-0002-PLAN-0001-WU-0001 | automated   | `4ce1e9920f` (#27); `76e48886f2` (#28)                        | GitHub Actions `ci.yml` job Document gate | Document gate on #27 and #28                                                               | 0    | PASS    | [Work Performed](#work-performed)   | true     | SPEC-0002-TSK-0001-EV-0001 |
| SPEC-0002-TSK-0001-EV-0003 | SPEC-0002-AC-0002 | SPEC-0002-PLAN-0001-WU-0002 | automated   | `76e48886f2` (#28)                                            | Node 24, GitHub Actions                   | Document gate: profiles, index parity, package coherence, boundary, lifecycle range, links | 0    | PASS    | [Work Performed](#work-performed)   | true     | none                       |
| SPEC-0002-TSK-0001-EV-0004 | SPEC-0002-AC-0003 | SPEC-0002-PLAN-0001-WU-0003 | automated   | `76e48886f2` here; the source repository's pull request #1587 | Source repository CI                      | Its document gate and governance tests                                                     | 0    | PASS    | [Work Performed](#work-performed)   | true     | none                       |

##### Resolution Links

EV-0001 records that no work unit has run.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent | Acceptance | Evidence                   | Decision                                                                           | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------ | ---------- | -------------------------- | ---------------------------------------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0002-AC-0001 | accept | accepted   | SPEC-0002-TSK-0001-EV-0002 | operator 2026-12-16: "accept SPEC-0002's AC-0001 to AC-0003 on the evidence above" | operator    | SPEC-0002-TSK-0001 | none          |
| SPEC-0002-AC-0002 | accept | accepted   | SPEC-0002-TSK-0001-EV-0003 | operator 2026-12-16: "accept SPEC-0002's AC-0001 to AC-0003 on the evidence above" | operator    | SPEC-0002-TSK-0001 | none          |
| SPEC-0002-AC-0003 | accept | accepted   | SPEC-0002-TSK-0001-EV-0004 | operator 2026-12-16: "accept SPEC-0002's AC-0001 to AC-0003 on the evidence above" | operator    | SPEC-0002-TSK-0001 | none          |

##### Remaining Conditions

The operator accepted SPEC-0002-AC-0001 to SPEC-0002-AC-0003 on 2026-12-16; the rows take effect when the pull request carrying them is merged. Nothing remains open.

#### Handoff

##### Promotion Receipt

| Meaning                                  | Owner                                                              | Disposition | Target                                         | Consumer Update                                                                                  | Verification                 | Accepted By | Residual |
| ---------------------------------------- | ------------------------------------------------------------------ | ----------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------- | ----------- | -------- |
| Which checks a document change must pass | [Quality policy](../../../00.workspace/04.quality/0002-quality.md) | promoted    | `ci.yml` job Document gate (#27, `4ce1e9920f`) | none: the policy already lists the governance document checks and says pull request CI runs them | SPEC-0002-PLAN-0001-CHK-0001 | operator    | none     |

The receipt closes the [Plan's Promotion Map](../plan.md#promotion-map).

##### Next Owner

None; the package awaits retirement.

## 적용과 확인

### 적용 방법

Record each work unit's commands and results here as it runs.

### 확인 기준

The Plan's selected checks.

## 관계와 출처

### 관련 문서

- [SPEC-0002](../spec.md)
- [SPEC-0002-PLAN-0001](../plan.md)

### 외부 근거

No external source.
