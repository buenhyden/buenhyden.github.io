---
title: "재승인을 기다리는 Task의 상태"
version: "1.0.0"
type: "sdlc/spec"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0009"
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Version 1.0.0 approved by the operator on 2026-12-24"
---

# 재승인을 기다리는 Task의 상태

## 문서 개요

### 목적과 독자

작업을 시작한 뒤 승인된 Spec이나 Plan의 의미를 고칠 때 Task를 어떤 상태로 두는지 정하는 변경의 계약과
수용 기준입니다. 운영자, 문서를 고치는 에이전트, 리뷰어가 읽습니다.

### 책임과 적용 범위

Stage 03 패키지의 Spec, Plan, Task 상태와 그것을 검사하는 코드만 다룹니다. 누가 승인하는지, 무엇이 의미
변경인지, 다른 단계 문서의 상태는 바꾸지 않습니다.

## 내용 계약

### 입력과 전제

- [생애주기 정책](../../00.workspace/03.process/0002-document-lifecycle.md)은 승인된 Spec이나 Plan의 의미를 고치면 `in-review`로 돌리고 새로 승인받게 합니다.
- 같은 정책은 승인되지 않은 Spec이나 Plan 아래의 Task가 `ready`, `in-progress`, `blocked`, `completed`일 수 없다고 합니다. 검사기도 그렇게 거부합니다.
- 시작한 Task는 `draft`로 돌아갈 수 없습니다. 그래서 두 규칙을 모두 지키려면 Task를 취소하는 수밖에 없습니다.
- SPEC-0008은 문구를 고치고도 `approved`로 두고, 승인받은 버전을 머리말에 적어 확인을 기다렸습니다. 상태만 보면 승인된 문서로 보입니다.
- [SDLC](../../00.workspace/03.process/0001-sdlc.md)는 구현이 승인된 Spec과 달라지면 Spec을 고치고 승인받은 뒤에 계속하게 합니다.

### 본문과 규칙

#### Overview

Persistence: flow-forward-with-history. 오래 남을 의미는 완료 전에 현재 소유 문서로 옮깁니다.

##### Goal

승인된 Spec이나 Plan을 고치는 동안 작업이 멈췄다는 사실을 상태로 나타내고, 검사기가 그 상태를 받아들이게 합니다.

다음은 범위 밖입니다.

- 끝난 패키지는 다시 열지 않습니다. 마지막 Task가 `completed`이면 새 Spec을 씁니다.
- 문구와 형식만 고치면 지금처럼 `approved`를 유지합니다.
- 이미 커밋된 패키지의 기록은 고치지 않습니다.

#### Behavior Contract

##### Inputs and Outputs

Spec과 Plan 가운데 하나라도 아래 상태일 때 Task와 실행 항목에 허용하는 상태입니다.

| Spec이나 Plan의 상태 | 허용                                         | 거부                                           |
| -------------------- | -------------------------------------------- | ---------------------------------------------- |
| `draft`              | `draft`, `cancelled`                         | `ready`, `in-progress`, `blocked`, `completed` |
| `in-review`          | `draft`, `blocked`, `completed`, `cancelled` | `ready`, `in-progress`                         |
| 모두 `approved`      | 기존과 같음                                  | 기존과 같음                                    |

- `in-review`에서 `completed`는 먼저 끝난 Task만 뜻합니다. 마지막 Task가 `completed`이면 지금처럼 종료 요청으로 보고 거부합니다.
- 시작하지 않은 `ready` Task도 멈출 수 있도록 Registry에 `ready`에서 `blocked`로 가는 전이를 더합니다.
- 의미를 고치는 커밋에서 Spec이나 Plan을 `in-review`로, `ready`와 `in-progress`인 Task를 `blocked`로 함께 바꾸고, Task의 `Blockers and Decisions`에 기다리는 승인을 적습니다.
- 승인을 받으면 Spec이나 Plan을 `approved`로 바꾸고 Task를 `in-progress`로 되돌립니다.

##### Failure Behavior

- 승인을 받지 못하면 고친 내용을 되돌려 이전 승인 내용으로 돌아가거나 Task를 취소합니다. `blocked`인 채로 구현을 계속하지 않습니다.
- 검사기는 거부할 때 지금처럼 파일, Task의 상태, 상위 문서의 상태를 함께 알립니다.

#### Acceptance Criteria

##### Criteria

| Criterion         | Outcome                                                                                                                          | Required |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------- |
| SPEC-0009-AC-0001 | Spec이나 Plan이 `in-review`이면 검사기가 `blocked`와 먼저 끝난 `completed` Task를 받아들이고, `ready`와 `in-progress`는 거부한다 | yes      |
| SPEC-0009-AC-0002 | `draft` 아래에서 시작한 Task와 승인 없는 종료 요청은 계속 거부되고, Registry가 `ready`에서 `blocked`로 가는 전이를 허용한다      | yes      |
| SPEC-0009-AC-0003 | 생애주기 정책과 Stage 03 진입 문서가 재승인 동안의 상태와 순서를 검사기와 같게 설명한다                                          | yes      |

##### Verification Strategy

| Check ID           | Guarantee                                     | Input                         | Trust Boundary | Required When | Evidence                                                       |
| ------------------ | --------------------------------------------- | ----------------------------- | -------------- | ------------- | -------------------------------------------------------------- |
| SPEC-0009-CHK-0001 | 허용하는 상태와 거부하는 상태가 표와 같다     | `scripts/lib/docs/`, Registry | 로컬, CI       | PR 전         | `npm run test:unit`                                            |
| SPEC-0009-CHK-0002 | 지금 있는 문서가 바뀐 검사에서도 통과한다     | `docs/`                       | 로컬, CI       | PR 전         | `npm run validate:docs`, `audit-package-coherence.mjs --check` |
| SPEC-0009-CHK-0003 | 정책의 설명과 검사기의 동작이 어긋나지 않는다 | `docs/`, `scripts/`           | 리뷰           | 병합 전       | 읽기 전용 에이전트 리뷰와 운영자의 최종 diff 검토              |

## 적용과 확인

### 적용 방법

[Plan](plan.md)의 작업 단위로 고치고 결과는 [Task](01.tasks/tsk-0001-reapproval-blocked.md)에 기록합니다.

### 확인 기준

필수 기준마다 Task에 `PASS` 증거가 있어야 합니다. 수용은 운영자가 결정합니다.

## 관계와 출처

### 관련 문서

- `defines`: [생애주기 정책](../../00.workspace/03.process/0002-document-lifecycle.md) — 재승인 동안의 Task 상태

### 외부 근거

외부 자료를 따르지 않습니다.
