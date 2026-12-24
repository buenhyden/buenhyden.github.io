---
title: "자사 패키지 갱신 기준 계획"
version: "1.1.2"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0008-PLAN-0001"
parent_ids: ["SPEC-0008"]
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request on 2026-12-24: 요청사항에서 미구현/미완료된 작업이 있는지 검토해서 이어서 계속 진행한다; versions 1.0.0 and 1.1.1 approved by the operator on 2026-12-24; 1.1.2 only records that approval"
---

# 자사 패키지 갱신 기준 계획

## 문서 개요

### 목적과 독자

[SPEC-0008](spec.md)을 구현하고 확인하는 순서입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 `7b705872fd`와 SPEC-0007을 퇴역시킨 로컬 커밋 위에서 작업합니다. 이 계획은 어떤 행동도 승인하지 않습니다.
커밋, push, 병합은 각각 운영자의 승인을 받습니다.

### 본문과 규칙

#### Overview

##### Constraints

- 문서만 바꿉니다. 새 검사기, 설정, 의존성은 추가하지 않습니다.
- 버전 PR #181이 `dev`에 병합되고 승격되기 전에는 `dev`에 넣지 않습니다. 먼저 넣으면 버전 PR이 뒤처집니다.
- `docs/00.workspace/`를 바꾸므로 High 등급입니다. GDE-0003이 정한 읽기 전용 에이전트의 네 분야 리뷰를 먼저 하고, 운영자가 최종 diff를 검토합니다.

#### Dependencies

##### Shared Resources

`docs/03.specs/README.md`를 SPEC-0007 퇴역 커밋과 함께 고치므로 그 커밋 위에 쌓습니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                          | Depends On                  | Owner                                                          | Write Scope                                                                       | Acceptance                                              | Checks                       |
| --------------------------- | -------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------- |
| SPEC-0008-PLAN-0001-WU-0001 | 유지보수 정책, SDLC, 품질 정책이 자사 패키지의 대기, 기록, 검사를 한 줄씩 정한다 | none                        | [SPEC-0008-TSK-0001](01.tasks/tsk-0001-first-party-updates.md) | `docs/00.workspace/{03.process,04.quality,06.maintenance}/**`, `docs/03.specs/**` | SPEC-0008-AC-0001, SPEC-0008-AC-0002, SPEC-0008-AC-0003 | SPEC-0008-PLAN-0001-CHK-0001 |
| SPEC-0008-PLAN-0001-WU-0002 | 갱신 절차가 기준을 다시 쓰지 않고 세 정책을 가리킨다                             | SPEC-0008-PLAN-0001-WU-0001 | [SPEC-0008-TSK-0001](01.tasks/tsk-0001-first-party-updates.md) | `docs/03.specs/**`, `docs/05.operations/**`                                       | SPEC-0008-AC-0003                                       | SPEC-0008-PLAN-0001-CHK-0001 |

##### Dependency Edges

- `WU-0002`는 `WU-0001`에서 정한 문장을 가리키므로 뒤에 합니다.
- 되돌릴 때는 커밋을 revert합니다. 그러면 자사 패키지도 7일과 14일을 기다리고, 이미 올린 버전에는 영향이 없습니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                             | Input   | Trust Boundary | Required When | Evidence                                                                                    |
| ---------------------------- | ------------------------------------- | ------- | -------------- | ------------- | ------------------------------------------------------------------------------------------- |
| SPEC-0008-PLAN-0001-CHK-0001 | 문서 형식, 링크, 개정 정보가 맞다     | `docs/` | 로컬, CI       | PR 전         | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-metadata-revision.mjs --staged` |
| SPEC-0008-PLAN-0001-CHK-0002 | 네 문서의 기준이 서로 어긋나지 않는다 | `docs/` | 리뷰           | 병합 전       | 읽기 전용 에이전트 리뷰와 운영자의 최종 diff 검토                                           |

##### Evidence Plan

문서만 바뀌므로 빌드와 브라우저 테스트는 실행하지 않습니다. 기준이 실제로 쓰이는지는 다음 디자인 시스템 갱신에서 봅니다.

#### Promotion Map

##### Durable Owners

| Meaning                                                            | Owner                                                                | Verification            |
| ------------------------------------------------------------------ | -------------------------------------------------------------------- | ----------------------- |
| 자사 패키지 둘만 기다리지 않고 올리고, 쓰기 전에 배포본을 확인한다 | [WS-MNT-0001](../../00.workspace/06.maintenance/0001-maintenance.md) | `npm run validate:docs` |
| 자사 패키지의 patch와 minor는 PR 기록으로 충분하다                 | [WS-PRC-0001](../../00.workspace/03.process/0001-sdlc.md)            | `npm run validate:docs` |
| 자사 패키지 갱신은 브라우저 테스트까지 통과해야 한다               | [품질 정책](../../00.workspace/04.quality/0002-quality.md)           | `npm run validate:docs` |

##### Consumer Updates

GDE-0001의 갱신 절차와, 다른 검사를 안내하던 배포 Runbook의 한 문장을 고칩니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

`WU-0001`, `WU-0002` 순서로 진행합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0008](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
