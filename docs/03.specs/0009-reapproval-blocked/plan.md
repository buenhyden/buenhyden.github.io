---
title: "재승인을 기다리는 Task의 상태 계획"
version: "1.1.2"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0009-PLAN-0001"
parent_ids: ["SPEC-0009"]
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Versions 1.0.0 and 1.1.1 approved by the operator on 2026-12-24; 1.1.2 only records that approval"
---

# 재승인을 기다리는 Task의 상태 계획

## 문서 개요

### 목적과 독자

[SPEC-0009](spec.md)를 구현하고 확인하는 순서입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 `1488a081f5`에서 작업합니다. 이 계획은 어떤 행동도 승인하지 않습니다.
커밋, push, 병합은 각각 운영자의 승인을 받습니다.

### 본문과 규칙

#### Overview

##### Constraints

- 상태를 판단하는 곳은 `package-coherence.mjs`와 `task-execution-state.mjs` 두 곳입니다. 규칙은 한 함수에 두고 두 곳이 함께 씁니다.
- 새 상태, 새 검사기, 새 의존성은 추가하지 않습니다.
- 정책과 검사기를 바꾸므로 High 등급입니다. 네 분야 리뷰와 운영자의 최종 diff 검토를 거칩니다.

#### Dependencies

##### Shared Resources

Registry의 Task 전이는 모든 Stage 03 패키지가 씁니다. 전이를 더하기만 하므로 지금 있는 문서의 상태는 바뀌지 않습니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                                                | Depends On                  | Owner                                                         | Write Scope                                                                                   | Acceptance                           | Checks                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------- |
| SPEC-0009-PLAN-0001-WU-0001 | 단위 테스트가 Spec의 상태 표를 확인하고, 검사기와 Registry가 그 표대로 동작한다                                        | none                        | [SPEC-0009-TSK-0001](01.tasks/tsk-0001-reapproval-blocked.md) | `docs/03.specs/**`, `docs/99.templates/registry.json`, `scripts/lib/docs/**`, `tests/unit/**` | SPEC-0009-AC-0001, SPEC-0009-AC-0002 | SPEC-0009-PLAN-0001-CHK-0001, SPEC-0009-PLAN-0001-CHK-0002 |
| SPEC-0009-PLAN-0001-WU-0002 | 생애주기 정책과 Stage 03 진입 문서가 재승인 동안의 상태와 순서, 승인이 거절됐을 때, 바뀐 기준의 증거와 수용을 설명한다 | SPEC-0009-PLAN-0001-WU-0001 | [SPEC-0009-TSK-0001](01.tasks/tsk-0001-reapproval-blocked.md) | `docs/00.workspace/03.process/**`, `docs/03.specs/**`                                         | SPEC-0009-AC-0003                    | SPEC-0009-PLAN-0001-CHK-0002                               |

##### Dependency Edges

- `WU-0001`은 테스트를 먼저 넣어 고치기 전에 실패하는 것을 확인한 뒤 코드를 고칩니다.
- `WU-0002`는 검사기의 실제 동작을 설명하므로 뒤에 합니다.
- 되돌릴 때는 두 작업 단위의 커밋을 함께 revert합니다. 그 전에 `in-review` 아래의 `blocked` Task가 있으면 먼저 승인이나 취소로 끝냅니다. 남겨 두면 옛 검사기가 거부합니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                 | Input                         | Trust Boundary | Required When | Evidence                                                                                                                           |
| ---------------------------- | ----------------------------------------- | ----------------------------- | -------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-0009-PLAN-0001-CHK-0001 | 허용하는 상태와 거부하는 상태가 표와 같다 | `scripts/lib/docs/`, Registry | 로컬, CI       | PR 전         | `npm run test:unit`, `npm run lint`, `npm run typecheck`                                                                           |
| SPEC-0009-PLAN-0001-CHK-0002 | 문서 형식, 링크, 상태, 개정 정보가 맞다   | `docs/`                       | 로컬, CI       | PR 전         | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-package-coherence.mjs --check`, `audit-metadata-revision.mjs --staged` |
| SPEC-0009-PLAN-0001-CHK-0003 | 정책의 설명과 검사기의 동작이 같다        | `docs/`, `scripts/`           | 리뷰           | 병합 전       | 읽기 전용 에이전트 리뷰와 운영자의 최종 diff 검토                                                                                  |

##### Evidence Plan

사이트 코드는 바뀌지 않으므로 빌드와 브라우저 테스트는 실행하지 않습니다. 재승인 절차는
이 패키지의 1.1.1 재승인에서 처음 쓰며 그 과정을 Task에 기록합니다.

#### Promotion Map

##### Durable Owners

| Meaning                                                 | Owner                                                                   | Verification            |
| ------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------- |
| 재승인을 기다리는 동안 시작한 Task는 `blocked`로 멈춘다 | [WS-PRC-0002](../../00.workspace/03.process/0002-document-lifecycle.md) | `npm run validate:docs` |
| 의미가 바뀐 기준은 증거와 수용을 새로 받는다            | [WS-PRC-0002](../../00.workspace/03.process/0002-document-lifecycle.md) | `npm run validate:docs` |
| Task는 `ready`와 `blocked` 사이를 오갈 수 있다          | [Registry](../../99.templates/registry.json)                            | `npm run test:unit`     |

##### Consumer Updates

`docs/03.specs/AGENTS.md`의 Task 상태 순서를 고칩니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

`WU-0001`, `WU-0002` 순서로 진행합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0009](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
