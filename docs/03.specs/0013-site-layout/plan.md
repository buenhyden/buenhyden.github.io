---
title: "블로그 화면의 배치 구현 계획"
version: "0.1.0"
type: "sdlc/plan"
status: "draft"
owner: "architect"
updated: "2026-12-25"
artifact_id: "SPEC-0013-PLAN-0001"
parent_ids: ["SPEC-0013"]
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Draft from the operator's layout choices of 2026-12-25, relayed by the design system session; not approved"
---

# 블로그 화면의 배치 구현 계획

## 문서 개요

### 목적과 독자

[SPEC-0013](spec.md)을 구현하고 확인하는 순서입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 `1dd8a98ac7` 위에서 작업합니다. 이 계획은 어떤 행동도 승인하지 않습니다. PR의 병합, `main` 승격과 배포는 운영자의 승인을 따로 받습니다.

### 본문과 규칙

#### Overview

##### Constraints

- 새 의존성은 없습니다. 디자인 시스템의 새 버전만 받습니다.
- 글을 고르고 묶는 규칙은 `src/lib`의 함수로 두고 시험 데이터로 확인합니다. 발행된 글이 한 주제뿐이라 화면만으로는 확인할 수 없습니다.
- 규칙마다 실패하는 테스트를 먼저 씁니다. 지금의 배치를 확인하던 테스트는 새 계약에 맞게 고칩니다.
- 화면마다 PR을 하나씩 만들어, 하나를 되돌려도 나머지가 동작하게 합니다.

#### Dependencies

##### Shared Resources

- 글 카드는 첫 화면, 기록 목록, 글 화면이 함께 씁니다. `WU-0001`이 만들고 뒤의 단위가 씁니다.
- `src/i18n`의 사전은 모든 단위가 고칩니다. 차례로 작업해 충돌을 피합니다.
- 디자인 시스템 3.7.0에 모자란 부품은 아래와 같습니다. 구현 전에 이슈로 알리고, 새 버전이 나오면 받습니다.

| 부품             | 쓰는 곳              | 3.7.0에서 모자란 점                                                                        |
| ---------------- | -------------------- | ------------------------------------------------------------------------------------------ |
| 연도로 묶는 경력 | `WU-0002`            | `ChronicleTimeline`이 묶음, 링크, 점 목록을 받지 않고 요약을 꼭 요구함                     |
| 연재 소개 카드   | `WU-0001`, `WU-0003` | `SeriesRoadmap`과 `SeriesDigestBox`에 앞의 몇 편, 두 개의 링크, 지도를 함께 둘 자리가 없음 |
| 태그 색인        | `WU-0003`            | 태그와 글 수를 링크로 보여 주는 부품이 없음                                                |

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                | Depends On                  | Owner                                                  | Write Scope                                                                                                  | Acceptance                                                                                                       | Checks                                                                                                                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-0013-PLAN-0001-WU-0001 | 첫 화면이 새 순서로 나오고, 글 카드가 새 그림 규칙을 쓰며, 이야기의 빈 버튼이 없다     | none                        | [SPEC-0013-TSK-0001](01.tasks/tsk-0001-site-layout.md) | `src/**`, `config/**`, `tests/**`, `package.json`, `package-lock.json`, `DESIGN.md`, `PRODUCT.md`, `docs/**` | SPEC-0013-AC-0001, SPEC-0013-AC-0002, SPEC-0013-AC-0003, SPEC-0013-AC-0006, SPEC-0013-AC-0009, SPEC-0013-AC-0010 | SPEC-0013-PLAN-0001-CHK-0001, SPEC-0013-PLAN-0001-CHK-0002, SPEC-0013-PLAN-0001-CHK-0003, SPEC-0013-PLAN-0001-CHK-0004, SPEC-0013-PLAN-0001-CHK-0005, SPEC-0013-PLAN-0001-CHK-0006 |
| SPEC-0013-PLAN-0001-WU-0002 | 경력이 연도로 묶이고 연도 이동과 구분별 건수가 나온다                                  | SPEC-0013-PLAN-0001-WU-0001 | [SPEC-0013-TSK-0001](01.tasks/tsk-0001-site-layout.md) | `src/**`, `config/**`, `tests/**`, `package.json`, `package-lock.json`, `DESIGN.md`, `PRODUCT.md`, `docs/**` | SPEC-0013-AC-0004, SPEC-0013-AC-0009, SPEC-0013-AC-0010                                                          | SPEC-0013-PLAN-0001-CHK-0001, SPEC-0013-PLAN-0001-CHK-0002, SPEC-0013-PLAN-0001-CHK-0003, SPEC-0013-PLAN-0001-CHK-0004, SPEC-0013-PLAN-0001-CHK-0005, SPEC-0013-PLAN-0001-CHK-0006 |
| SPEC-0013-PLAN-0001-WU-0003 | 기록 목록에 세 보기와 주제별 거르기가 있고, 첫 화면의 연재 카드에 "전체 목차"가 생긴다 | SPEC-0013-PLAN-0001-WU-0002 | [SPEC-0013-TSK-0001](01.tasks/tsk-0001-site-layout.md) | `src/**`, `config/**`, `tests/**`, `package.json`, `package-lock.json`, `DESIGN.md`, `PRODUCT.md`, `docs/**` | SPEC-0013-AC-0005, SPEC-0013-AC-0006, SPEC-0013-AC-0009, SPEC-0013-AC-0010                                       | SPEC-0013-PLAN-0001-CHK-0001, SPEC-0013-PLAN-0001-CHK-0002, SPEC-0013-PLAN-0001-CHK-0003, SPEC-0013-PLAN-0001-CHK-0004, SPEC-0013-PLAN-0001-CHK-0005, SPEC-0013-PLAN-0001-CHK-0006 |
| SPEC-0013-PLAN-0001-WU-0004 | 글 화면에 핵심 요약, 주제별 상자, 같은 주제의 글이 나온다                              | SPEC-0013-PLAN-0001-WU-0003 | [SPEC-0013-TSK-0001](01.tasks/tsk-0001-site-layout.md) | `src/**`, `config/**`, `tests/**`, `DESIGN.md`, `PRODUCT.md`, `docs/**`                                      | SPEC-0013-AC-0007, SPEC-0013-AC-0009, SPEC-0013-AC-0010                                                          | SPEC-0013-PLAN-0001-CHK-0001, SPEC-0013-PLAN-0001-CHK-0002, SPEC-0013-PLAN-0001-CHK-0003, SPEC-0013-PLAN-0001-CHK-0004, SPEC-0013-PLAN-0001-CHK-0005, SPEC-0013-PLAN-0001-CHK-0006 |
| SPEC-0013-PLAN-0001-WU-0005 | 프로젝트, 기술, 소개가 새 배치로 나온다                                                | SPEC-0013-PLAN-0001-WU-0004 | [SPEC-0013-TSK-0001](01.tasks/tsk-0001-site-layout.md) | `src/**`, `tests/**`, `DESIGN.md`, `PRODUCT.md`, `docs/**`                                                   | SPEC-0013-AC-0008, SPEC-0013-AC-0009, SPEC-0013-AC-0010                                                          | SPEC-0013-PLAN-0001-CHK-0001, SPEC-0013-PLAN-0001-CHK-0002, SPEC-0013-PLAN-0001-CHK-0004, SPEC-0013-PLAN-0001-CHK-0005, SPEC-0013-PLAN-0001-CHK-0006                               |

##### Dependency Edges

- 순서는 첫 화면, 경력, 기록 목록, 글, 나머지 프로필입니다. 부품을 기다리느라 한 단위가 막히면, 그 단위를 `blocked`로 두고 부품이 필요 없는 다음 단위를 먼저 할지 운영자에게 묻습니다.
- "전체 목차"는 연재 보기가 생기는 `WU-0003`에서 붙입니다. 그 전에는 "1편부터 읽기"만 둡니다.
- 되돌릴 때는 그 단위의 PR을 revert합니다. 새 머리말 항목은 선택 사항이라 글에 남아도 발행이 막히지 않습니다. 새 `tab`과 `facet`이 든 주소는 전체 목록으로 열립니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                              | Input                 | Trust Boundary | Required When | Evidence                                                                                  |
| ---------------------------- | ------------------------------------------------------ | --------------------- | -------------- | ------------- | ----------------------------------------------------------------------------------------- |
| SPEC-0013-PLAN-0001-CHK-0001 | 화면의 순서, 거르기, 주소, 접근성이 계약과 같다        | 빌드한 `out/`         | 로컬, CI       | PR 전         | `npm run test:e2e`                                                                        |
| SPEC-0013-PLAN-0001-CHK-0002 | 글을 고르고 묶는 규칙이 여러 주제와 빈 데이터에서 맞다 | `src/`, 시험 데이터   | 로컬, CI       | PR 전         | `npm run lint`, `npm run typecheck`, `npm run test:unit`                                  |
| SPEC-0013-PLAN-0001-CHK-0003 | 새 머리말 항목을 받고 잘못된 값을 거절한다             | `content/`, `config/` | 로컬, CI       | PR 전         | `npm run validate:config-contracts`, `npm run test:contracts`, `npm run test:integration` |
| SPEC-0013-PLAN-0001-CHK-0004 | 정적 내보내기가 맞다                                   | `out/`                | 로컬, CI       | PR 전         | `npm run build`, `npm run verify:export`                                                  |
| SPEC-0013-PLAN-0001-CHK-0005 | 문서 형식과 링크가 맞다                                | `docs/`               | 로컬, CI       | PR 전         | `npm run validate:docs`                                                                   |
| SPEC-0013-PLAN-0001-CHK-0006 | 배치가 운영자의 선택과 같다                            | 바꾸기 전과 후의 화면 | 운영자         | PR 병합 전    | 운영자의 확인                                                                             |

##### Evidence Plan

단위마다 바꾸기 전과 후를 390px, 768px, 1440px, 낮과 밤, 두 언어로 찍어 운영자에게 보여 줍니다. 같은 조건에서 axe와 가로 넘침을 확인하고, JavaScript가 없을 때와 움직임을 줄였을 때도 봅니다. 화면 사진은 저장소에 넣지 않습니다. 디자인 시스템을 올리는 PR은 받은 파일의 해시와 크기 변화를 함께 적습니다.

#### Promotion Map

##### Durable Owners

| Meaning                             | Owner                                                                                     | Verification            |
| ----------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------- |
| 첫 화면과 목록의 주소가 지킬 요구   | [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md)                           | `npm run validate:docs` |
| 화면의 배치, 카드의 그림, 글의 상자 | [DESIGN.md](../../../DESIGN.md)                                                           | `npm run validate:docs` |
| 화면별 주소와 목적, 쪽의 크기       | [PRODUCT.md](../../../PRODUCT.md)                                                         | `npm run validate:docs` |
| 새 머리말 항목을 쓰는 방법          | [GDE-0002](../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) | `npm run validate:docs` |

##### Consumer Updates

위 문서와 글 템플릿 `config/templates/entry.template.md`, 첫 화면을 설명하는 PROD-AD-0006을 고칩니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

작업 단위 하나를 PR 하나로 만들고, 운영자가 화면을 확인한 뒤 다음 단위를 시작합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0013](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
