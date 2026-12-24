---
title: "자사 패키지 갱신 기준 실행"
version: "0.1.0"
type: "sdlc/task"
status: "draft"
owner: "doc-governor"
updated: "2026-12-24"
artifact_id: "SPEC-0008-TSK-0001"
parent_ids: ["SPEC-0008-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request on 2026-12-24: 요청사항에서 미구현/미완료된 작업이 있는지 검토해서 이어서 계속 진행한다"
---

# 자사 패키지 갱신 기준 실행

## 문서 개요

### 목적과 독자

SPEC-0008의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

두 작업 단위의 유일한 실행 기록입니다. 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `7b705872fd` (`dev`)
- 근거: 운영자의 2026-12-24 요청 "요청사항에서 미구현/미완료된 작업이 있는지 검토해서 이어서 계속 진행한다". 이 요청은 초안 작성의 근거이며, Spec과 Plan의 승인은 아직 받지 않았습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0008-PLAN-0001-WU-0001`과 `SPEC-0008-PLAN-0001-WU-0002`를 수행해 SPEC-0008의 기준 세 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 유지보수 정책, SDLC, 품질 정책, GDE-0001에서 의존성 갱신의 기준을 찾고, 3.1.0과 3.2.0을 올린 기록과 비교했습니다. 정책은 아직 고치지 않았습니다.

##### Blockers and Decisions

- 승인: 정책을 바꾸는 일이라 Spec과 Plan의 승인을 받은 뒤 시작합니다.
- 순서: 버전 PR #181이 뒤처지지 않도록 0.10.8 릴리스 뒤에 `dev`에 넣습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                | Work Unit                   | Method    | Input                                         | Tool and Config | Command                                                   | Exit | Result | Location                                                                        | Required | Resolves |
| -------------------------- | ------------------------------------------------------- | --------------------------- | --------- | --------------------------------------------- | --------------- | --------------------------------------------------------- | ---- | ------ | ------------------------------------------------------------------------------- | -------- | -------- |
| SPEC-0008-TSK-0001-EV-0001 | SPEC-0008-AC-0001, SPEC-0008-AC-0002, SPEC-0008-AC-0003 | SPEC-0008-PLAN-0001-WU-0001 | automated | `7b705872fd`의 유지보수 정책, SDLC, 품질 정책 | grep            | `grep -c '@buenhyden'` (세 파일 모두 0건, 고치기 전 상태) | 1    | FAIL   | [0001-maintenance.md](../../../00.workspace/06.maintenance/0001-maintenance.md) | true     | none     |

##### Resolution Links

`EV-0001`은 고치기 전에 자사 패키지의 기준이 없음을 확인한 결과이며, 아직 해결하지 않았습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | -------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0008-AC-0001 | undecided | pending    | none     | none     | none        | SPEC-0008-TSK-0001 | none          |
| SPEC-0008-AC-0002 | undecided | pending    | none     | none     | none        | SPEC-0008-TSK-0001 | none          |
| SPEC-0008-AC-0003 | undecided | pending    | none     | none     | none        | SPEC-0008-TSK-0001 | none          |

##### Remaining Conditions

Spec과 Plan의 승인, 두 작업 단위의 실행, 기준의 수용이 남아 있습니다.

#### Handoff

##### Promotion Receipt

아직 없습니다. 운영자가 기준을 수용하면 이 자리에 이전 표를 씁니다.

##### Next Owner

운영자가 Spec과 Plan을 승인하면 `doc-governor`가 `WU-0001`을 시작합니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0008-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0008](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
