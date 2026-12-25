---
title: "사이트 검색의 교체 실행"
version: "0.1.1"
type: "sdlc/task"
status: "ready"
owner: "frontend-implementer"
updated: "2026-12-26"
artifact_id: "SPEC-0014-TSK-0001"
parent_ids: ["SPEC-0014-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "blog"
  layer: "product"
adoption: "Approved by the operator on 2026-12-26: Spec과 Plan(SPEC-0014)을 승인된 것으로 기록"
---

# 사이트 검색의 교체 실행

## 문서 개요

### 목적과 독자

SPEC-0014의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위 하나의 유일한 실행 기록입니다. `main` 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `fd80bd3a22` (`dev`)
- 승인: 운영자의 2026-12-26 지시 "검색 교체의 Spec과 Plan(SPEC-0014)을 승인된 것으로 기록한 뒤, 검색 교체를 로컬 브랜치에서 구현". 푸시와 PR은 포함하지 않습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 작업 단위를 수행해 SPEC-0014의 기준 여섯 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 지금 검색 코드와 디자인 시스템 3.7.0의 엔진을 읽고, 지금 글로 두 검색의 결과와 색인의 크기를 비교해 초안을 썼습니다. 구현은 하지 않았습니다. 비교에 쓴 스크립트는 저장소에 넣지 않았습니다.

##### Blockers and Decisions

- Spec과 Plan이 승인되어 구현을 시작합니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                                   | Work Unit                   | Method    | Input               | Tool and Config      | Command             | Exit | Result  | Location | Required | Resolves |
| -------------------------- | -------------------------------------------------------------------------- | --------------------------- | --------- | ------------------- | -------------------- | ------------------- | ---- | ------- | -------- | -------- | -------- |
| SPEC-0014-TSK-0001-EV-0001 | SPEC-0014-AC-0001, SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0005 | SPEC-0014-PLAN-0001-WU-0001 | automated | 실제 글로 만든 색인 | Vitest               | `npm run test:unit` | none | NOT_RUN | none     | true     | none     |
| SPEC-0014-TSK-0001-EV-0002 | SPEC-0014-AC-0002, SPEC-0014-AC-0004, SPEC-0014-AC-0006                    | SPEC-0014-PLAN-0001-WU-0001 | automated | 빌드한 `out/`       | Playwright, Chromium | `npm run test:e2e`  | none | NOT_RUN | none     | true     | none     |

##### Resolution Links

없습니다. 아직 실행한 검사가 없습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0014-AC-0001 | undecided | pending    | SPEC-0014-TSK-0001-EV-0001 | none     | none        | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0002 | undecided | pending    | SPEC-0014-TSK-0001-EV-0002 | none     | none        | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0003 | undecided | pending    | SPEC-0014-TSK-0001-EV-0001 | none     | none        | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0004 | undecided | pending    | SPEC-0014-TSK-0001-EV-0002 | none     | none        | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0005 | undecided | pending    | SPEC-0014-TSK-0001-EV-0001 | none     | none        | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0006 | undecided | pending    | SPEC-0014-TSK-0001-EV-0002 | none     | none        | SPEC-0014-TSK-0001 | none          |

##### Remaining Conditions

모든 기준이 남아 있습니다.

#### Handoff

##### Promotion Receipt

작업 단위를 마칠 때 이 Task가 Plan의 Promotion Map을 따라 기록합니다.

##### Next Owner

`frontend-implementer`가 `SPEC-0014-PLAN-0001-WU-0001`을 진행합니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0014-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0014](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
