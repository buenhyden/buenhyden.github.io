---
title: "Document Gate and Product Documents Plan"
version: "1.0.1"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-16"
artifact_id: "SPEC-0002-PLAN-0001"
adoption: "운영자 2026-12-16: 'approve both Specs and Plans' (1.0.0)"
parent_ids: ["SPEC-0002"]
layer: "specs"
scope:
  subject: "site"
  layer: "workspace"
---

# Document Gate and Product Documents Plan

## 문서 개요

### 목적과 독자

This Plan orders the work of [SPEC-0002](spec.md) for the operator and the document-governance and devops maintainers.

### 책임과 적용 범위

It covers the work units, their order, the checks and the evidence. `blog-data`'s removal of the moved documents is its own change.

## 내용 계약

### 입력과 전제

The input is SPEC-0002 at this revision. No work unit starts before the operator approves the Spec and this Plan.

### 본문과 규칙

#### Overview

##### Outcome

The gate runs in CI first, so the moved documents are checked as they arrive.

##### Constraints

- Moved documents keep their identifiers; parts about `blog-data`'s private notes stay there.
- `blog-data` deletes its copies only after they are merged here.

#### Dependencies

##### Prerequisites

- The operator's approval of the Spec and this Plan.

##### Shared Resources

- `.github/workflows/ci.yml`: written only by WU-0001.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                       | Depends On                  | Owner                                                             | Write Scope                                                                   | Acceptance        | Checks                       |
| --------------------------- | --------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------- | ---------------------------- |
| SPEC-0002-PLAN-0001-WU-0001 | CI runs the document gate on pull requests into `main`                                        | none                        | [TSK-0001](01.tasks/tsk-0001-governance-and-product-documents.md) | `.github/**`, `package.json`, `tests/**`                                      | SPEC-0002-AC-0001 | SPEC-0002-PLAN-0001-CHK-0001 |
| SPEC-0002-PLAN-0001-WU-0002 | The nine product documents are current documents here with their identifiers                  | SPEC-0002-PLAN-0001-WU-0001 | [TSK-0001](01.tasks/tsk-0001-governance-and-product-documents.md) | `docs/01.requirements/**`, `docs/02.architecture/**`, `docs/05.operations/**` | SPEC-0002-AC-0002 | SPEC-0002-PLAN-0001-CHK-0001 |
| SPEC-0002-PLAN-0001-WU-0003 | `blog-data` records the moved documents in its history owners and deletes them and the copies | SPEC-0002-PLAN-0001-WU-0002 | [TSK-0001](01.tasks/tsk-0001-governance-and-product-documents.md) | `blog-data`, under its SPEC-0180                                              | SPEC-0002-AC-0003 | SPEC-0002-PLAN-0001-CHK-0002 |

##### Dependency Edges

WU-0002 follows WU-0001; WU-0003 follows WU-0002.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                               | Input              | Trust Boundary | Required When   | Evidence        |
| ---------------------------- | --------------------------------------- | ------------------ | -------------- | --------------- | --------------- |
| SPEC-0002-PLAN-0001-CHK-0001 | The document gate passes here           | Branch checkout    | Local and CI   | Every work unit | Command results |
| SPEC-0002-PLAN-0001-CHK-0002 | `blog-data`'s checks pass after removal | `blog-data` branch | Local and CI   | WU-0003         | Command results |

##### Evidence Plan

Each work unit records its commands and results in the Task.

#### Promotion Map

##### Durable Owners

| Meaning                                  | Owner                                                           | Verification                 |
| ---------------------------------------- | --------------------------------------------------------------- | ---------------------------- |
| Which checks a document change must pass | [Quality policy](../../00.workspace/04.quality/0002-quality.md) | SPEC-0002-PLAN-0001-CHK-0001 |

##### Consumer Updates

The README routers of the receiving stages list the moved documents.

## 적용과 확인

### 적용 방법

Run the work units in the order above, one pull request each.

### 확인 기준

The selected checks, with results in the Task.

## 관계와 출처

### 관련 문서

- [SPEC-0002](spec.md)

### 외부 근거

No external source.
