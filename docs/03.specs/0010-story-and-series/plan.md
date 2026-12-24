---
title: "시험 이야기 페이지와 늘어나는 글 구현 계획"
version: "0.1.0"
type: "sdlc/plan"
status: "draft"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0010-PLAN-0001"
parent_ids: ["SPEC-0010"]
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-24: 남아 있는 1.2.3.4.5.6 진행 (item 3, the 4K story in the blog and the business site)"
---

# 시험 이야기 페이지와 늘어나는 글 구현 계획

## 문서 개요

### 목적과 독자

[SPEC-0010](spec.md)을 구현하고 확인하는 순서입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 `3558aae1ad` 위에서 작업합니다. 이야기 이미지는 비공개 디자인 시스템 저장소에서 이미 변환한 웹 파일만 가져옵니다.
이 계획은 어떤 행동도 승인하지 않습니다. `main` 병합과 배포는 운영자의 승인을 따로 받습니다.

### 본문과 규칙

#### Overview

##### Constraints

- 새 의존성은 없습니다. 움직임, 쪽 나누기와 시리즈 상자는 설치된 디자인 시스템이 맡습니다.
- 공개 저장소의 Git 기록에 들어간 이미지는 되돌려도 기록에 남습니다. 커밋 전에 파일 목록과 이미지 정보를 확인합니다.
- 이미지 약 17MB로 저장소와 배포 파일이 커집니다. 페이지는 화면 크기에 맞는 파일만 받습니다.

#### Dependencies

##### Shared Resources

`src/i18n`의 사전과 이미지 목록 `src/generated/image-manifest.json`을 두 작업 단위가 함께 씁니다. 차례로 작업해 충돌을 피합니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                | Depends On                  | Owner                                                       | Write Scope                                                                                                   | Acceptance                                                                                    | Checks                                                                                   |
| --------------------------- | -------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| SPEC-0010-PLAN-0001-WU-0001 | 아카이브가 쪽을 나누고, 시리즈 글이 서로 이어지며, 카드에서 글로 화면이 전환된다       | none                        | [SPEC-0010-TSK-0001](01.tasks/tsk-0001-story-and-series.md) | `src/**`, `tests/**`, `docs/03.specs/**`                                                                      | SPEC-0010-AC-0005, SPEC-0010-AC-0006, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-CHK-0001, SPEC-0010-PLAN-0001-CHK-0002                               |
| SPEC-0010-PLAN-0001-WU-0002 | 이야기 페이지와 이미지가 두 언어로 나오고 검색에는 나오지 않는다                       | SPEC-0010-PLAN-0001-WU-0001 | [SPEC-0010-TSK-0001](01.tasks/tsk-0001-story-and-series.md) | `src/**`, `public/images/parallax/**`, `scripts/media/**`, `scripts/audit/**`, `tests/**`, `docs/03.specs/**` | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-CHK-0001, SPEC-0010-PLAN-0001-CHK-0002, SPEC-0010-PLAN-0001-CHK-0003 |
| SPEC-0010-PLAN-0001-WU-0003 | `DESIGN.md`, `PRODUCT.md`와 가이드가 새 화면을 설명하고, 운영자가 홈으로 넓힐지 정한다 | SPEC-0010-PLAN-0001-WU-0002 | [SPEC-0010-TSK-0001](01.tasks/tsk-0001-story-and-series.md) | `DESIGN.md`, `PRODUCT.md`, `docs/**`                                                                          | SPEC-0010-AC-0008                                                                             | SPEC-0010-PLAN-0001-CHK-0004, SPEC-0010-PLAN-0001-CHK-0005                               |

##### Dependency Edges

- 위험이 낮은 목록과 시리즈를 먼저 하고, 이미지를 더하는 이야기를 뒤에 합니다.
- 되돌릴 때는 작업 단위의 커밋을 revert합니다. 이야기 페이지는 메뉴와 사이트맵에 없어, 지워도 끊기는 링크가 없습니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                             | Input                    | Trust Boundary | Required When  | Evidence                                                              |
| ---------------------------- | ----------------------------------------------------- | ------------------------ | -------------- | -------------- | --------------------------------------------------------------------- |
| SPEC-0010-PLAN-0001-CHK-0001 | 이야기, 쪽 나누기, 시리즈와 기존 화면이 계약과 같다   | 빌드한 `out/`            | 로컬, CI       | PR 전          | `npm run test:e2e`                                                    |
| SPEC-0010-PLAN-0001-CHK-0002 | 컴포넌트와 쪽 계산이 맞고 디자인 시스템 규칙을 지킨다 | `src/`, `tests/unit/`    | 로컬, CI       | PR 전          | `npm run lint`, `npm run typecheck`, `npm run test:unit`              |
| SPEC-0010-PLAN-0001-CHK-0003 | 이미지와 정적 내보내기가 맞고 비공개 자료가 없다      | `public/images/`, `out/` | 로컬, CI       | PR 전          | `npm run build`, `npm run verify:export`, `npm run validate:boundary` |
| SPEC-0010-PLAN-0001-CHK-0004 | 문서 형식과 링크가 맞다                               | `docs/`                  | 로컬, CI       | PR 전          | `npm run validate:docs`, `validate-cross-links.mjs`                   |
| SPEC-0010-PLAN-0001-CHK-0005 | 장면이 블로그에 어울린다                              | 낮과 밤의 화면           | 운영자         | `main` 병합 전 | 운영자의 확인                                                         |

##### Evidence Plan

글이 여섯 편뿐이므로 쪽 나누기는 30편의 시험 데이터를 쓰는 단위 테스트로 봅니다. 이야기는 디자인 시스템의 시각 검사(`@buenhyden/design-system/testing/playwright`)로 낮과 밤을 봅니다. 리뷰 등급은 PR을 열 때 바뀐 파일로 정합니다.

#### Promotion Map

##### Durable Owners

| Meaning                                     | Owner                                                                 | Verification            |
| ------------------------------------------- | --------------------------------------------------------------------- | ----------------------- |
| 표지와 이야기, 이미지의 규칙                | [DESIGN.md](../../../DESIGN.md)                                       | `npm run validate:docs` |
| 이야기 페이지의 주소와 검색 제외            | [PRODUCT.md](../../../PRODUCT.md)                                     | `npm run validate:docs` |
| 이야기 이미지를 가져오고 장면을 고치는 방법 | [GDE-0001](../../05.operations/01.guides/0001-design-system-usage.md) | `npm run validate:docs` |

##### Consumer Updates

위 세 문서만 고칩니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

`WU-0001`, `WU-0002`, `WU-0003` 순서로 진행합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0010](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
