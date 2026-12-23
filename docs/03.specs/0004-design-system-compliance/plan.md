---
title: "디자인 시스템 구현 준수 계획"
version: "1.0.0"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0004-PLAN-0001"
parent_ids: ["SPEC-0004"]
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-23: 디자인 시스템의 구현 내용을 준수; approved by the operator on 2026-12-24"
---

# 디자인 시스템 구현 준수 계획

## 문서 개요

### 목적과 독자

[SPEC-0004](spec.md)를 구현하고 확인하는 순서입니다. 구현자와 리뷰어가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

디자인 시스템 3.1.0 갱신 커밋 위에서 작업합니다. 운영자의 2026-12-23 요청이 로컬 변경의 근거이며,
push와 병합은 따로 승인받습니다.

### 본문과 규칙

#### Overview

##### Constraints

화면의 색과 도구 모양이 바뀝니다. 되돌릴 수 없는 변경은 없습니다. 패키지에서만 고칠 수 있는
문제는 운영자에게 넘깁니다.

#### Dependencies

##### Shared Resources

`package.json`은 버전 갱신 PR과 이 작업이 함께 고칩니다. 갱신 PR을 먼저 병합합니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                               | Depends On                  | Owner                                                               | Write Scope                                                                              | Acceptance                                                                 | Checks                                                     |
| --------------------------- | ----------------------------------------------------- | --------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------- |
| SPEC-0004-PLAN-0001-WU-0001 | 직접 만든 UI와 스타일을 패키지 부품과 토큰으로 바꾼다 | none                        | [SPEC-0004-TSK-0001](01.tasks/tsk-0001-design-system-compliance.md) | `src/app/**`, `src/components/**`, `src/i18n/**`, `tests/unit/ad-consent.unit.test.tsx`  | SPEC-0004-AC-0001, SPEC-0004-AC-0002                                       | SPEC-0004-PLAN-0001-CHK-0001, SPEC-0004-PLAN-0001-CHK-0002 |
| SPEC-0004-PLAN-0001-WU-0002 | 린트와 E2E가 새 상태를 지키고 문서가 이를 설명한다    | SPEC-0004-PLAN-0001-WU-0001 | [SPEC-0004-TSK-0001](01.tasks/tsk-0001-design-system-compliance.md) | `package.json`, `tests/e2e/**`, `DESIGN.md`, `docs/03.specs/**`, `docs/05.operations/**` | SPEC-0004-AC-0001, SPEC-0004-AC-0002, SPEC-0004-AC-0003, SPEC-0004-AC-0004 | SPEC-0004-PLAN-0001-CHK-0003, SPEC-0004-PLAN-0001-CHK-0004 |

##### Dependency Edges

소스를 먼저 바꿔야 린트에 넣은 검사기가 통과합니다. 되돌릴 때는 커밋을 revert하고 다시 빌드합니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                            | Input                  | Trust Boundary | Required When | Evidence                                            |
| ---------------------------- | ------------------------------------ | ---------------------- | -------------- | ------------- | --------------------------------------------------- |
| SPEC-0004-PLAN-0001-CHK-0001 | 금지된 UI가 소스에 없다              | `src/`, `package.json` | 로컬, CI       | 커밋과 PR 전  | `npm run lint`                                      |
| SPEC-0004-PLAN-0001-CHK-0002 | 타입, 단위 동작, 내보내기가 유지된다 | 전체 작업 트리         | 로컬, CI       | PR 전         | `typecheck`, `test:unit`, `build`, `verify:export`  |
| SPEC-0004-PLAN-0001-CHK-0003 | 브라우저 동작과 접근성이 유지된다    | `./out/`               | 로컬 브라우저  | PR 전         | `npm run test:e2e`                                  |
| SPEC-0004-PLAN-0001-CHK-0004 | 문서 형식과 링크가 맞다              | `docs/`, `DESIGN.md`   | 로컬, CI       | PR 전         | `npm run validate:docs`, `validate-cross-links.mjs` |

##### Evidence Plan

모든 검사를 PR 전에 로컬에서 실행하고, 리뷰로 바뀐 부분은 다시 실행합니다. PR에서는 CI가 린트, 타입, 단위, 통합, 문서 검사를 맡습니다.

#### Promotion Map

##### Durable Owners

| Meaning                                       | Owner                                                                 | Verification                                       |
| --------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------- |
| 화면이 쓰는 부품, 스타일 시트, 작은 글자의 색 | [DESIGN.md](../../../DESIGN.md)                                       | `node scripts/validation/validate-cross-links.mjs` |
| 부품 사용 규칙, 검사기 실행, 버전 갱신 절차   | [GDE-0001](../../05.operations/01.guides/0001-design-system-usage.md) | `npm run validate:docs`                            |

##### Consumer Updates

`src/`의 구현자와 리뷰어가 두 문서를 읽습니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

`WU-0001`, `WU-0002` 순서로 진행합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0004](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다. 패키지 규칙은 Spec에 적은 파일이 근거입니다.
