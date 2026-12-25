---
title: "사이트 검색의 교체 구현 계획"
version: "1.0.0"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-26"
artifact_id: "SPEC-0014-PLAN-0001"
parent_ids: ["SPEC-0014"]
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Approved by the operator on 2026-12-26: Spec과 Plan(SPEC-0014)을 승인된 것으로 기록"
---

# 사이트 검색의 교체 구현 계획

## 문서 개요

### 목적과 독자

[SPEC-0014](spec.md)를 구현하고 확인하는 순서입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 최신 커밋 위에서 작업합니다. 이 계획은 어떤 행동도 승인하지 않습니다. PR의 병합, `main` 승격과 배포는 운영자의 승인을 따로 받습니다.

### 본문과 규칙

#### Overview

##### Constraints

- 새 의존성은 없습니다. 설치된 디자인 시스템 3.7.0만 씁니다.
- Spec의 검색어 32개와 정답을 테스트로 먼저 옮기고, 지금 검색에서 실패하는 것을 확인한 뒤 엔진을 바꿉니다.
- 정답은 발행된 글의 주소입니다. 글이 늘어도 깨지지 않게 순위가 아니라 앞의 세 결과에 있는지 봅니다.

#### Dependencies

##### Shared Resources

- `src/components/BlogShell.tsx`와 `src/i18n`은 SPEC-0013의 남은 단위도 고칩니다. 먼저 병합된 쪽에 맞춥니다.
- 색인의 모양은 생성기, 검색 창, `scripts/audit/verify-static-export.mjs`가 함께 읽습니다. 한 PR에서 함께 고칩니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                       | Depends On | Owner                                                    | Write Scope                                                 | Acceptance                                                                                                       | Checks                                                                                                                                               |
| --------------------------- | ----------------------------------------------------------------------------- | ---------- | -------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-0014-PLAN-0001-WU-0001 | 검색 창이 디자인 시스템의 엔진으로 찾고, 따로 만든 검색 코드와 옛 색인이 없다 | none       | [SPEC-0014-TSK-0001](01.tasks/tsk-0001-search-engine.md) | `src/**`, `scripts/**`, `tests/**`, `PRODUCT.md`, `docs/**` | SPEC-0014-AC-0001, SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0005, SPEC-0014-AC-0006 | SPEC-0014-PLAN-0001-CHK-0001, SPEC-0014-PLAN-0001-CHK-0002, SPEC-0014-PLAN-0001-CHK-0003, SPEC-0014-PLAN-0001-CHK-0004, SPEC-0014-PLAN-0001-CHK-0005 |

##### Dependency Edges

- 단위가 하나이므로 순서가 없습니다.
- 되돌릴 때는 PR을 revert합니다. 색인은 빌드할 때 다시 만들므로 옛 모양으로 함께 돌아갑니다. 주소는 바뀌지 않습니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                               | Input                        | Trust Boundary | Required When | Evidence                                      |
| ---------------------------- | ------------------------------------------------------- | ---------------------------- | -------------- | ------------- | --------------------------------------------- |
| SPEC-0014-PLAN-0001-CHK-0001 | 검색어 32개와 안내, 수, 강조가 계약과 같다              | 실제 글로 만든 색인          | 로컬, CI       | PR 전         | `npm run test:unit`, `npm run test:contracts` |
| SPEC-0014-PLAN-0001-CHK-0002 | 검색 창의 안내, 오류와 다시 시도, 키보드, 접근성이 맞다 | 빌드한 `out/`                | 로컬, CI       | PR 전         | `npm run test:e2e`                            |
| SPEC-0014-PLAN-0001-CHK-0003 | 색인이 언어마다 나뉘고 정적 내보내기가 맞다             | `out/`                       | 로컬, CI       | PR 전         | `npm run build`, `npm run verify:export`      |
| SPEC-0014-PLAN-0001-CHK-0004 | 없앤 함수를 쓰는 곳이 없다                              | `src/`, `scripts/`, `tests/` | 로컬, CI       | PR 전         | `npm run lint`, `npm run typecheck`           |
| SPEC-0014-PLAN-0001-CHK-0005 | 문서 형식과 링크가 맞다                                 | `docs/`                      | 로컬, CI       | PR 전         | `npm run validate:docs`                       |

##### Evidence Plan

바꾸기 전과 후의 검색 창을 390px과 1440px, 낮과 밤, 두 언어로 찍어 운영자에게 보여 줍니다. 꼭 맞는 결과, 비슷한 결과, 결과 없음, 오류를 봅니다. 색인의 크기와 첫 비슷한 검색에 걸린 시간을 함께 적습니다. 화면 사진은 저장소에 넣지 않습니다.

#### Promotion Map

##### Durable Owners

| Meaning                                | Owner                                                                                     | Verification            |
| -------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------- |
| 검색이 지킬 요구                       | [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md)                           | `npm run validate:docs` |
| 검색의 동작과 색인 파일                | [PRODUCT.md](../../../PRODUCT.md)                                                         | `npm run validate:docs` |
| 색인을 만드는 방법, 동의어를 더하는 곳 | [GDE-0002](../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) | `npm run validate:docs` |

##### Consumer Updates

위 문서와 검색 구조를 설명하는 PROD-AD-0006을 고칩니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

한 PR로 만들고, 운영자가 화면을 확인한 뒤 병합합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0014](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
