---
title: "화면 언어에 맞는 라벨 계획"
version: "1.0.0"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0007-PLAN-0001"
parent_ids: ["SPEC-0007"]
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-24: 요청사항에서 남아 있는 작업이 있는지 검토해서 이어서 계속 진행한다; approved by the operator on 2026-12-24"
---

# 화면 언어에 맞는 라벨 계획

## 문서 개요

### 목적과 독자

[SPEC-0007](spec.md)을 구현하고 확인하는 순서입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 `0d04cb1322` 위에서 작업합니다. 이 계획은 어떤 행동도 승인하지 않습니다. 커밋, push, 병합과 배포는 각각
운영자의 승인을 받습니다.

### 본문과 규칙

#### Overview

##### Constraints

- 새 의존성과 새 번역 도구는 추가하지 않습니다. 라벨은 지금 쓰는 사전에 넣습니다.
- 커밋은 `fix`로 적습니다. 버전이 올라가므로 이 변경이 SPEC-0006의 첫 릴리스 대상이 됩니다.

#### Dependencies

##### Shared Resources

`src/i18n`의 사전 타입을 두 언어가 함께 씁니다. 다른 작업 브랜치는 없습니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                                   | Depends On                  | Owner                                                       | Write Scope                                 | Acceptance                                              | Checks                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| SPEC-0007-PLAN-0001-WU-0001 | 브라우저 테스트를 먼저 더해 실패를 확인하고, 라벨과 읽기 시간을 고치고, 이미지 변환 함수를 한 곳에 모은다 | none                        | [SPEC-0007-TSK-0001](01.tasks/tsk-0001-localized-labels.md) | `src/**`, `tests/**`                        | SPEC-0007-AC-0001, SPEC-0007-AC-0002, SPEC-0007-AC-0003 | SPEC-0007-PLAN-0001-CHK-0001, SPEC-0007-PLAN-0001-CHK-0002, SPEC-0007-PLAN-0001-CHK-0003 |
| SPEC-0007-PLAN-0001-WU-0002 | 구현 가이드가 패키지 부품에 번역한 라벨을 넘기는 규칙을 설명한다                                          | SPEC-0007-PLAN-0001-WU-0001 | [SPEC-0007-TSK-0001](01.tasks/tsk-0001-localized-labels.md) | `docs/03.specs/**`, `docs/05.operations/**` | SPEC-0007-AC-0001                                       | SPEC-0007-PLAN-0001-CHK-0004                                                             |

##### Dependency Edges

- `WU-0002`는 `WU-0001`에서 정한 이름을 적으므로 뒤에 합니다.
- 되돌릴 때는 커밋을 revert합니다. 저장된 데이터나 주소가 바뀌지 않아 다른 조치는 없습니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                 | Input         | Trust Boundary | Required When | Evidence                                                 |
| ---------------------------- | ----------------------------------------- | ------------- | -------------- | ------------- | -------------------------------------------------------- |
| SPEC-0007-PLAN-0001-CHK-0001 | 두 언어의 라벨과 읽기 시간이 계약과 같다  | 빌드한 `out/` | 로컬, CI       | PR 전         | `npm run test:e2e`                                       |
| SPEC-0007-PLAN-0001-CHK-0002 | 사전, 컴포넌트, 디자인 시스템 규칙이 맞다 | `src/`        | 로컬, CI       | PR 전         | `npm run lint`, `npm run typecheck`, `npm run test:unit` |
| SPEC-0007-PLAN-0001-CHK-0003 | 정적 내보내기가 유지된다                  | 빌드한 `out/` | 로컬, CI       | PR 전         | `npm run build`, `npm run verify:export`                 |
| SPEC-0007-PLAN-0001-CHK-0004 | 문서 형식과 링크가 맞다                   | `docs/`       | 로컬, CI       | PR 전         | `npm run validate:docs`, `validate-cross-links.mjs`      |

##### Evidence Plan

새 브라우저 테스트는 고치기 전 빌드에서 실패하는 것을 먼저 확인합니다. 리뷰 등급은 PR을 열 때 바뀐 파일로 정합니다.

#### Promotion Map

##### Durable Owners

| Meaning                                                       | Owner                                                                 | Verification            |
| ------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------- |
| 패키지 부품의 영어 기본 라벨 대신 사전의 번역한 라벨을 넘긴다 | [GDE-0001](../../05.operations/01.guides/0001-design-system-usage.md) | `npm run validate:docs` |

##### Consumer Updates

가이드 한 곳만 고칩니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

`WU-0001`, `WU-0002` 순서로 진행합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0007](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
