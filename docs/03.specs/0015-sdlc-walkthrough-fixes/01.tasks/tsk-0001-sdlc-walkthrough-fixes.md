---
title: "문서 절차의 빈칸 정리 실행"
version: "0.4.0"
type: "sdlc/task"
status: "in-progress"
owner: "doc-governor"
updated: "2026-12-31"
artifact_id: "SPEC-0015-TSK-0001"
parent_ids: ["SPEC-0015-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Approved by the operator on 2026-12-31: SPEC-0015의 Spec과 Plan을 승인된 것으로 기록하고 로컬 브랜치에서 고치고 커밋"
---

# 문서 절차의 빈칸 정리 실행

## 문서 개요

### 목적과 독자

SPEC-0015의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

네 작업 단위의 유일한 실행 기록입니다. `main` 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `70778ec234` (`dev`)
- 승인: 운영자의 2026-12-31 지시 "SPEC-0015의 Spec과 Plan을 승인된 것으로 기록하고, 그 내용대로 로컬 브랜치 docs/sdlc-walkthrough-fixes에서 고치고 커밋". 푸시와 PR은 포함하지 않습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 네 작업 단위를 수행해 SPEC-0015의 기준 다섯 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 읽기 전용 에이전트 둘이 여섯 가지 일을 문서만 보고 따라갔고, 찾은 것의 근거가 된 줄을 열어 확인했습니다. 한 에이전트가 일을 막는다고 본 4번은 SDLC에 답이 있어 추측해야 하는 것으로 낮췄습니다.
- 번호 검사에 목록 네 곳을 넣어 시험했습니다. 세 곳에서 번호 7개를 읽었고, 명세 색인은 열 이름이 `Current owner`여서 읽지 못했습니다. 저장소의 코드는 바꾸지 않았습니다.
- 검사: 종료 목록 네 곳을 읽게 했고, 명세 색인의 열 이름을 `Current Owner`로 맞췄습니다. 테스트 4개를 먼저 써서 3개가 실패하는 것을 확인한 뒤 고쳤습니다. 나머지 1개는 그대로 두어야 할 링크 검사입니다.
- Stage 98을 보는 코드를 지우고, 남은 일에 맞게 파일 이름을 `archive-boundary.mjs`에서 `reference-direction.mjs`로 바꿨습니다.
- 정책, 안내, 운영 절차, 양식, 역할을 Spec의 표대로 고쳤습니다. Spec 묶음이 없는 일은 PR 설명이 Task를 대신한다는 문장을 SDLC에 더했습니다. 공급자별 역할 파일은 생성기를 실행했고 달라진 것이 없었습니다.
- 첫 번째 다시 따라가기(커밋 `1c8bbcd142`): 고친 문서를 쓰지 않은 읽기 전용 에이전트 둘이 막는 것 1건, 추측할 것 9건, 가벼운 것 8건을 냈습니다. 근거가 된 줄을 열어 확인했고, 아래 두 건을 뺀 모두를 이 묶음에서 고쳤습니다.
  - 막는 것: 잘못 발행한 글을 되돌리는 브랜치와 사람이 없었습니다. 배포 절차에 적었습니다.
  - 번호 검사가 놓친 것: 조회 자료 색인의 종료 목록과 `inc-`로 시작하는 사고 번호입니다. 종료 목록에 행이 있는 README가 검사에서 빠지면 실패하는 테스트를 더했습니다. 이 테스트들도 고치기 전에 실패하는 것을 확인했습니다.
  - 그 밖에: 수용 행을 담은 PR의 등급, 삭제의 승인, 작은 제품 변경과 요구사항, 수용하는 사람, 사후 분석을 만드는 시점과 게시한 뒤의 수정, 종료 행의 위치, 조사 자료의 인용입니다.
  - 고치지 않은 것 1: 검증, Git 절차, 환경 문서의 소유자가 `devops-engineer`인 것은 내용의 책임자를 뜻하므로 두었습니다. `doc-governor` 역할에 소유자와 합의해 쓴다고 적었습니다.
  - 고치지 않은 것 2: 앞머리의 `lifecycle` 칸을 설명하는 문서가 없습니다. 모든 양식에 걸친 일이라 이 묶음에서 다루지 않습니다. 소유자는 `doc-governor`입니다.

##### Blockers and Decisions

2026-12-31에 운영자가 Spec과 Plan을 승인했습니다. 막는 것은 없습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria          | Work Unit                   | Method    | Input                   | Tool and Config    | Command                                                                          | Exit | Result  | Location | Required | Resolves |
| -------------------------- | ----------------- | --------------------------- | --------- | ----------------------- | ------------------ | -------------------------------------------------------------------------------- | ---- | ------- | -------- | -------- | -------- |
| SPEC-0015-TSK-0001-EV-0001 | SPEC-0015-AC-0001 | SPEC-0015-PLAN-0001-WU-0002 | automated | 고친 문서               | 저장소의 문서 검사 | `npm run validate:docs`                                                          | none | NOT_RUN | 이 Task  | true     | none     |
| SPEC-0015-TSK-0001-EV-0002 | SPEC-0015-AC-0002 | SPEC-0015-PLAN-0001-WU-0001 | automated | 시험용 문서와 지금 문서 | vitest             | `npm run test:unit`                                                              | none | NOT_RUN | 이 Task  | true     | none     |
| SPEC-0015-TSK-0001-EV-0003 | SPEC-0015-AC-0003 | SPEC-0015-PLAN-0001-WU-0001 | automated | 시험용 문서             | vitest             | `npm run test:unit`                                                              | none | NOT_RUN | 이 Task  | true     | none     |
| SPEC-0015-TSK-0001-EV-0004 | SPEC-0015-AC-0004 | SPEC-0015-PLAN-0001-WU-0003 | automated | 역할 문서와 생성한 파일 | 저장소의 역할 검사 | `node scripts/validation/validate-agent-imports.mjs`, `npm run test:integration` | none | NOT_RUN | 이 Task  | true     | none     |
| SPEC-0015-TSK-0001-EV-0005 | SPEC-0015-AC-0005 | SPEC-0015-PLAN-0001-WU-0004 | review    | 고친 문서만             | 읽기 전용 에이전트 | 여섯 가지 일을 다시 따라가기                                                     | none | NOT_RUN | 이 Task  | true     | none     |

아직 아무 검사도 실행하지 않았습니다.

##### Resolution Links

실패한 행이 없어 연결할 것이 없습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------- | ------------- |
| SPEC-0015-AC-0001 | undecided | pending    | SPEC-0015-TSK-0001-EV-0001 | none     | none        | doc-governor  | none          |
| SPEC-0015-AC-0002 | undecided | pending    | SPEC-0015-TSK-0001-EV-0002 | none     | none        | doc-governor  | none          |
| SPEC-0015-AC-0003 | undecided | pending    | SPEC-0015-TSK-0001-EV-0003 | none     | none        | doc-governor  | none          |
| SPEC-0015-AC-0004 | undecided | pending    | SPEC-0015-TSK-0001-EV-0004 | none     | none        | doc-governor  | none          |
| SPEC-0015-AC-0005 | undecided | pending    | SPEC-0015-TSK-0001-EV-0005 | none     | none        | doc-governor  | none          |

##### Remaining Conditions

검사 다섯 개와 기준 다섯 개가 모두 남아 있습니다. 소유자는 `doc-governor`입니다.

#### Handoff

##### Promotion Receipt

이 Task가 묶음의 마지막 Task입니다. 완료할 때 Plan의 Promotion Map을 여기에 닫습니다.

##### Next Owner

`doc-governor`가 첫 작업 단위를 시작합니다.

## 적용과 확인

### 적용 방법

작업 단위를 끝낼 때마다 실행한 것과 결과를 이 문서에 적습니다.

### 확인 기준

이 문서의 `completed`는 실행이 끝났다는 뜻입니다. 수용은 Criterion Decisions의 행이 따로 기록합니다.

## 관계와 출처

### 관련 문서

- `implements`: [Plan](../plan.md) — 작업 단위와 검사
- `verifies`: [SPEC-0015](../spec.md) — 수용 기준

### 외부 근거

외부 자료를 따르지 않습니다.
