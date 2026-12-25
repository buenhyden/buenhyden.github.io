---
title: "홈의 이야기 링크 구현 계획"
version: "1.0.1"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-25"
artifact_id: "SPEC-0012-PLAN-0001"
parent_ids: ["SPEC-0012"]
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Approved by the operator on 2026-12-25: 이야기 링크의 Spec과 Plan은 앞서 여쭌 대로 승인"
---

# 홈의 이야기 링크 구현 계획

## 문서 개요

### 목적과 독자

[SPEC-0012](spec.md)를 구현하고 확인하는 순서입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 `4713977314` 위에서 작업합니다. 이 계획은 어떤 행동도 승인하지 않습니다. `main` 병합과 배포는 운영자의 승인을 따로 받습니다.

### 본문과 규칙

#### Overview

##### Constraints

- 새 의존성과 새 컴포넌트는 없습니다. 홈에 이미 있는 링크의 모양을 씁니다.
- 시험 기간을 확인하던 브라우저 테스트는 반대의 계약을 확인하게 고칩니다. 지우지 않습니다.

#### Dependencies

##### Shared Resources

없습니다. 작업 단위가 하나입니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                      | Depends On | Owner                                                         | Write Scope                                                                                                                                                                                                                                                                                                                   | Acceptance                                              | Checks                                                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| SPEC-0012-PLAN-0001-WU-0001 | 홈에 이야기 링크가 있고, 이야기 페이지가 검색과 사이트맵에 나오며, 문서가 새 상태를 설명한다 | none       | [SPEC-0012-TSK-0001](01.tasks/tsk-0001-story-link-on-home.md) | `src/components/HomeLandingView.tsx`, `src/components/StoryView.tsx`(주석), `src/i18n/**`, `src/app/[locale]/story/page.tsx`, `scripts/content/generate-static-seo-and-search.mjs`, `tests/**`, `DESIGN.md`, `PRODUCT.md`, `docs/03.specs/**`, `docs/05.operations/01.guides/0002-web-implementation-and-content-pipeline.md` | SPEC-0012-AC-0001, SPEC-0012-AC-0002, SPEC-0012-AC-0003 | SPEC-0012-PLAN-0001-CHK-0001, SPEC-0012-PLAN-0001-CHK-0002, SPEC-0012-PLAN-0001-CHK-0003, SPEC-0012-PLAN-0001-CHK-0004 |

##### Dependency Edges

- 앞선 작업 단위가 없습니다.
- 되돌릴 때는 커밋을 revert합니다. 링크가 사라지고 `noindex`가 돌아오며, 이야기의 주소는 그대로 남아 끊기는 링크가 없습니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                 | Input         | Trust Boundary | Required When | Evidence                                                 |
| ---------------------------- | ----------------------------------------- | ------------- | -------------- | ------------- | -------------------------------------------------------- |
| SPEC-0012-PLAN-0001-CHK-0001 | 링크, 검색 설정과 기존 화면이 계약과 같다 | 빌드한 `out/` | 로컬, CI       | PR 전         | `npm run test:e2e`                                       |
| SPEC-0012-PLAN-0001-CHK-0002 | 코드가 디자인 시스템 규칙을 지킨다        | `src/`        | 로컬, CI       | PR 전         | `npm run lint`, `npm run typecheck`, `npm run test:unit` |
| SPEC-0012-PLAN-0001-CHK-0003 | 정적 내보내기와 사이트맵이 맞다           | `out/`        | 로컬, CI       | PR 전         | `npm run build`, `npm run verify:export`                 |
| SPEC-0012-PLAN-0001-CHK-0004 | 문서 형식과 링크가 맞다                   | `docs/`       | 로컬, CI       | PR 전         | `npm run validate:docs`                                  |

##### Evidence Plan

홈의 요청 목록에 이야기의 이미지가 없는지 브라우저 테스트로 봅니다. 375px과 1440px의 낮과 밤은 임시 스크립트로 axe를 돌립니다. 링크의 모양은 휴대폰과 데스크톱의 낮과 밤 화면을 직접 봅니다. 리뷰 등급은 PR을 열 때 바뀐 파일로 정합니다.

#### Promotion Map

##### Durable Owners

| Meaning                          | Owner                             | Verification            |
| -------------------------------- | --------------------------------- | ----------------------- |
| 표지 아래의 링크와 이야기의 자리 | [DESIGN.md](../../../DESIGN.md)   | `npm run validate:docs` |
| 이야기 페이지의 주소와 검색 공개 | [PRODUCT.md](../../../PRODUCT.md) | `npm run validate:docs` |

##### Consumer Updates

위 두 문서와 페이지 목록이 있는 GDE-0002를 고칩니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

작업 단위 하나를 PR 하나로 만듭니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0012](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
