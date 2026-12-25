---
title: "홈의 이야기 링크 실행"
version: "0.1.0"
type: "sdlc/task"
status: "draft"
owner: "frontend-implementer"
updated: "2026-12-25"
artifact_id: "SPEC-0012-TSK-0001"
parent_ids: ["SPEC-0012-PLAN-0001"]
layer: "specs"
lifecycle: "draft"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-25: 블로그와 사업 사이트에는 위 두 권장안으로 이야기 링크의 Spec과 Plan 초안을 로컬에 작성"
---

# 홈의 이야기 링크 실행

## 문서 개요

### 목적과 독자

SPEC-0012의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위 하나의 유일한 실행 기록입니다. `main` 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `4713977314` (`dev`)
- 근거: 운영자의 2026-12-25 요청 "블로그와 사업 사이트에는 위 두 권장안으로 이야기 링크의 Spec과 Plan 초안을 로컬에 작성". Spec과 Plan은 아직 승인되지 않았으므로 구현을 시작하지 않습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0012-PLAN-0001-WU-0001`을 수행해 SPEC-0012의 기준 세 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 홈의 표지와 링크, 이야기 페이지의 검색 설정, 사이트맵 생성기와 시험 기간의 테스트를 읽고 초안을 썼습니다. 구현은 하지 않았습니다.

##### Blockers and Decisions

Spec과 Plan의 승인을 기다립니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                | Work Unit                   | Method    | Input         | Tool and Config        | Command                                  | Exit | Result  | Location | Required | Resolves |
| -------------------------- | ------------------------------------------------------- | --------------------------- | --------- | ------------- | ---------------------- | ---------------------------------------- | ---- | ------- | -------- | -------- | -------- |
| SPEC-0012-TSK-0001-EV-0001 | SPEC-0012-AC-0001, SPEC-0012-AC-0002, SPEC-0012-AC-0003 | SPEC-0012-PLAN-0001-WU-0001 | automated | 빌드한 `out/` | Playwright, Chromium   | `npm run test:e2e`                       | none | NOT_RUN | none     | true     | none     |
| SPEC-0012-TSK-0001-EV-0002 | SPEC-0012-AC-0002, SPEC-0012-AC-0003                    | SPEC-0012-PLAN-0001-WU-0001 | automated | `out/`        | Next.js, 내보내기 검사 | `npm run build`, `npm run verify:export` | none | NOT_RUN | none     | true     | none     |

##### Resolution Links

없습니다. 아직 실행한 검사가 없습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0012-AC-0001 | undecided | pending    | SPEC-0012-TSK-0001-EV-0001 | none     | none        | SPEC-0012-TSK-0001 | none          |
| SPEC-0012-AC-0002 | undecided | pending    | SPEC-0012-TSK-0001-EV-0001 | none     | none        | SPEC-0012-TSK-0001 | none          |
| SPEC-0012-AC-0003 | undecided | pending    | SPEC-0012-TSK-0001-EV-0001 | none     | none        | SPEC-0012-TSK-0001 | none          |

##### Remaining Conditions

모든 기준이 남아 있습니다.

#### Handoff

##### Promotion Receipt

작업을 마칠 때 이 Task가 Plan의 Promotion Map을 따라 기록합니다.

##### Next Owner

운영자가 Spec과 Plan을 승인하면 `frontend-implementer`가 `SPEC-0012-PLAN-0001-WU-0001`을 시작합니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0012-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0012](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
