---
title: "블로그 화면의 배치 실행"
version: "0.5.0"
type: "sdlc/task"
owner: "frontend-implementer"
updated: "2026-12-26"
artifact_id: "SPEC-0013-TSK-0001"
parent_ids: ["SPEC-0013-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "blog"
  layer: "product"
adoption: "Approved by the operator on 2026-12-25: 이 Spec과 Plan을 승인"
---

# 블로그 화면의 배치 실행

## 문서 개요

### 목적과 독자

SPEC-0013의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위 다섯 개의 유일한 실행 기록입니다. `main` 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `1dd8a98ac7` (`dev`)
- 승인: 운영자의 2026-12-25 지시 "이 Spec과 Plan을 승인하시고, 문서를 커밋하고, 부품 세 가지를 요청하는 이슈를 hy.design-system 저장소에 올린 뒤, 로컬 브랜치에서 첫 화면 구현을 시작". 푸시, PR, 병합과 배포는 따로 승인받습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 작업 단위 다섯 개를 차례로 수행해 SPEC-0013의 기준 열 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 지금 화면의 코드, 글과 경력 데이터, 디자인 시스템 3.7.0의 부품, 처음 만든 블로그의 화면을 비교하고 초안을 썼습니다. 구현은 하지 않았습니다.
- `ITEM-1`: 첫 화면의 순서, 대표 글, 고른 글, 주제 구역의 조건, 소개 링크, 글 카드의 그림과 연재 순서, 이야기의 버튼을 구현했습니다. 연재 카드는 이슈 151번의 부품을 기다리며 지금 모양으로 새 자리에 두었습니다. 규칙의 테스트 8개는 구현 전에 실패하는 것을 먼저 확인했습니다.
- 카드의 무늬는 색을 주제가, 모양을 글 주소가 정합니다. 주제마다 한 가지로 두면 지금 글 8편의 그림이 모두 같아집니다.
- 주제 구역이 나오지 않으므로 그 카드의 그림 수와 폭을 보던 브라우저 검사는 구역 순서 검사로 바꿨습니다. 주제가 셋일 때의 동작은 단위 테스트가 확인합니다. 그 화면의 폭은 주제가 셋이 될 때 다시 확인해야 합니다.
- 독립 리뷰의 지적 여덟 건을 `f8c09a16fb`에서 반영했습니다. "전체 기록 보기"를 카드 아래로 옮기고, 카드가 읽지 못하는 그림 주소를 머리말 검사가 막게 하고, 느슨한 테스트를 고쳤습니다. 이야기의 겹친 장면에서 버튼을 보던 검사는 주제와 무관한 세 장면에만 남습니다.
- `ITEM-4`: 운영자의 결정(2026-12-25)에 따라 부품을 기다리는 동안 글 화면을 먼저 구현했습니다. 핵심 요약, 주제별 상자, 같은 주제의 글 두 편을 더했고 목차와 글자 크기 조절은 고치지 않았습니다. `keyPoints`나 `topicBlock`을 쓴 글이 아직 없어, 글 여섯 편에 시험 문장을 잠시 넣은 빌드로 상자 여섯 종류의 화면을 본 뒤 원고를 되돌렸습니다. axe에 남은 항목은 댓글 서비스 Giscus의 틀 안에 있고 바꾸기 전에도 같습니다.
- 글 화면의 독립 리뷰 지적 여덟 건을 `857925c678`에서 반영했습니다. 상자 여섯 종류의 화면은 시험 빌드에서 눈으로 본 것이 전부이며 브라우저 자동 검사에는 없습니다. 상자를 쓴 첫 글이 들어올 때 다시 확인해야 합니다.
- `ITEM-5`: 프로젝트의 검색, 연도, 쪽 나누기와 세 칸, 기술의 세 칸과 프로젝트·글의 수, 소개의 전환점과 경력 링크를 구현했습니다. 전환점은 경력 데이터의 `career`와 `study` 항목 다섯 개이며, 진행 중인 `personal` 항목은 뺐습니다. 거르기를 바꾸면 첫 쪽으로 돌아갑니다. 쪽 나누기 때문에 JavaScript가 없으면 프로젝트 목록에는 처음 여섯 개만 보입니다. Spec은 이 화면에 그 조건을 두지 않으며, 나머지 주소는 사이트맵에 있습니다.
- 나머지 프로필 화면을 390px, 768px, 1440px의 낮과 밤, 두 언어로 찍어 보았고 가로 넘침은 없었습니다. 거른 목록과 빈 결과는 한국어 낮 화면만 세 폭에서 보았습니다. 모두 움직임을 줄인 상태였고, JavaScript가 없는 화면은 따로 찍지 않았습니다. axe에 남은 항목은 영어 화면에서 하위 메뉴와 바닥글의 이름이 같다는 것(`landmark-unique`)이며, 하위 메뉴와 바닥글은 이번에 고치지 않았습니다.
- 프로필 화면의 독립 리뷰 지적 열한 건 가운데 `8c3ecd02b2`와 이 기록에서 아홉 건을 반영했습니다. 주소의 모르는 값은 전체로 읽고, 결과 수를 소리로 알리고, 초기화 뒤 초점을 결과 수로 옮기고, 전환점을 마친 때의 순서로 바꿨습니다. 남은 것은 둘입니다. 검색 칸에 `all`만 쓰면 지워지는 것은 디자인 시스템의 동작이고, 한국어 카드의 `Present`는 원고의 값이라 발행 PR에서 고쳐야 합니다. 화면 사진은 이 수정 전에 찍은 것입니다.

| Item   | Work Unit                   | Owner                | Status      | Blocker                                                |
| ------ | --------------------------- | -------------------- | ----------- | ------------------------------------------------------ |
| ITEM-1 | SPEC-0013-PLAN-0001-WU-0001 | frontend-implementer | blocked     | 디자인 시스템의 연재 소개 카드(이슈 151번)             |
| ITEM-2 | SPEC-0013-PLAN-0001-WU-0002 | frontend-implementer | blocked     | 디자인 시스템의 연도로 묶는 경력(이슈 151번)           |
| ITEM-3 | SPEC-0013-PLAN-0001-WU-0003 | frontend-implementer | blocked     | 디자인 시스템의 연재 소개 카드와 태그 색인(이슈 151번) |
| ITEM-4 | SPEC-0013-PLAN-0001-WU-0004 | frontend-implementer | in-progress | none                                                   |
| ITEM-5 | SPEC-0013-PLAN-0001-WU-0005 | frontend-implementer | in-progress | none                                                   |

##### Blockers and Decisions

- Spec과 Plan이 승인되어 `ITEM-1`부터 시작합니다.
- 디자인 시스템 3.7.0에 모자란 부품 세 가지는 Plan의 Shared Resources에 있습니다. `hy.design-system` 이슈 151번으로 알렸습니다. `ITEM-2`와 `ITEM-3`은 이 부품을 기다립니다.
- 운영자는 2026-12-25에 "프로젝트·기술·소개 화면을 로컬에서 구현"하라고 지시해, 부품을 기다리는 동안 `ITEM-5`를 먼저 하도록 정했습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                                                      | Work Unit                   | Method      | Input                                                                                    | Tool and Config      | Command                                                                                                                                                                                                                                                       | Exit | Result  | Location                                                                            | Required | Resolves |
| -------------------------- | --------------------------------------------------------------------------------------------- | --------------------------- | ----------- | ---------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------- | ----------------------------------------------------------------------------------- | -------- | -------- |
| SPEC-0013-TSK-0001-EV-0001 | SPEC-0013-AC-0001, SPEC-0013-AC-0002, SPEC-0013-AC-0003, SPEC-0013-AC-0006, SPEC-0013-AC-0009 | SPEC-0013-PLAN-0001-WU-0001 | automated   | 빌드한 `out/`                                                                            | Playwright, Chromium | `npm run test:e2e`                                                                                                                                                                                                                                            | none | NOT_RUN | none                                                                                | true     | none     |
| SPEC-0013-TSK-0001-EV-0002 | SPEC-0013-AC-0004, SPEC-0013-AC-0009                                                          | SPEC-0013-PLAN-0001-WU-0002 | automated   | 빌드한 `out/`                                                                            | Playwright, Chromium | `npm run test:e2e`                                                                                                                                                                                                                                            | none | NOT_RUN | none                                                                                | true     | none     |
| SPEC-0013-TSK-0001-EV-0003 | SPEC-0013-AC-0005, SPEC-0013-AC-0006, SPEC-0013-AC-0009                                       | SPEC-0013-PLAN-0001-WU-0003 | automated   | 빌드한 `out/`                                                                            | Playwright, Chromium | `npm run test:e2e`                                                                                                                                                                                                                                            | none | NOT_RUN | none                                                                                | true     | none     |
| SPEC-0013-TSK-0001-EV-0004 | SPEC-0013-AC-0007, SPEC-0013-AC-0009                                                          | SPEC-0013-PLAN-0001-WU-0004 | automated   | 빌드한 `out/`                                                                            | Playwright, Chromium | `npm run test:e2e`                                                                                                                                                                                                                                            | none | NOT_RUN | none                                                                                | true     | none     |
| SPEC-0013-TSK-0001-EV-0005 | SPEC-0013-AC-0008, SPEC-0013-AC-0009                                                          | SPEC-0013-PLAN-0001-WU-0005 | automated   | 빌드한 `out/`                                                                            | Playwright, Chromium | `npm run test:e2e`                                                                                                                                                                                                                                            | none | NOT_RUN | none                                                                                | true     | none     |
| SPEC-0013-TSK-0001-EV-0006 | SPEC-0013-AC-0010                                                                             | SPEC-0013-PLAN-0001-WU-0005 | observation | 바꾸기 전과 후의 화면                                                                    | 운영자의 확인        | none                                                                                                                                                                                                                                                          | none | NOT_RUN | none                                                                                | true     | none     |
| SPEC-0013-TSK-0001-EV-0007 | SPEC-0013-AC-0002, SPEC-0013-AC-0003, SPEC-0013-AC-0006                                       | SPEC-0013-PLAN-0001-WU-0001 | automated   | 커밋 `8b062afa69`를 빌드한 `out/`. 연재 카드 제외                                        | Playwright, Chromium | `npm run test:e2e` (93개 통과)                                                                                                                                                                                                                                | 0    | PASS    | [static-export.spec.ts](../../../../tests/e2e/static-export.spec.ts)                | true     | none     |
| SPEC-0013-TSK-0001-EV-0008 | SPEC-0013-AC-0001, SPEC-0013-AC-0002, SPEC-0013-AC-0003, SPEC-0013-AC-0006                    | SPEC-0013-PLAN-0001-WU-0001 | automated   | 커밋 `8b062afa69`, 시험 데이터                                                           | Vitest               | `npm run test:unit` (116개 통과)                                                                                                                                                                                                                              | 0    | PASS    | [home-layout.unit.test.tsx](../../../../tests/unit/home-layout.unit.test.tsx)       | true     | none     |
| SPEC-0013-TSK-0001-EV-0009 | SPEC-0013-AC-0002, SPEC-0013-AC-0003, SPEC-0013-AC-0006                                       | SPEC-0013-PLAN-0001-WU-0001 | automated   | 커밋 `f8c09a16fb`를 빌드한 `out/`. 연재 카드 제외                                        | Playwright, Chromium | `npm run test:e2e` (93개 통과)                                                                                                                                                                                                                                | 0    | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)          | true     | none     |
| SPEC-0013-TSK-0001-EV-0010 | SPEC-0013-AC-0001, SPEC-0013-AC-0002, SPEC-0013-AC-0003, SPEC-0013-AC-0006                    | SPEC-0013-PLAN-0001-WU-0001 | automated   | 커밋 `f8c09a16fb`, 시험 데이터                                                           | Vitest               | `npm run lint`, `npm run typecheck`, `npm run test:unit` (117개 통과), `npm run test:contracts` (6개 통과), `npm run validate:config-contracts`, `npm run build`, `npm run verify:export`, `npm run validate:docs`                                            | 0    | PASS    | [home-layout.unit.test.tsx](../../../../tests/unit/home-layout.unit.test.tsx)       | true     | none     |
| SPEC-0013-TSK-0001-EV-0011 | SPEC-0013-AC-0007                                                                             | SPEC-0013-PLAN-0001-WU-0004 | automated   | 커밋 `0152065e88`을 빌드한 `out/`                                                        | Playwright, Chromium | `npm run test:e2e` (95개 통과)                                                                                                                                                                                                                                | 0    | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)          | true     | none     |
| SPEC-0013-TSK-0001-EV-0012 | SPEC-0013-AC-0007                                                                             | SPEC-0013-PLAN-0001-WU-0004 | automated   | 커밋 `0152065e88`, 시험 데이터                                                           | Vitest               | `npm run lint`, `npm run typecheck`, `npm run test:unit` (125개 통과), `npm run test:integration` (24개 통과), `npm run test:contracts` (6개 통과), `npm run validate:config-contracts`, `npm run build`, `npm run verify:export`, `npm run validate:docs`    | 0    | PASS    | [entry-layout.unit.test.tsx](../../../../tests/unit/entry-layout.unit.test.tsx)     | true     | none     |
| SPEC-0013-TSK-0001-EV-0013 | SPEC-0013-AC-0007                                                                             | SPEC-0013-PLAN-0001-WU-0004 | automated   | 커밋 `857925c678`을 빌드한 `out/`. 핵심 요약과 상자를 쓴 글이 없어 같은 주제의 글만 확인 | Playwright, Chromium | `npm run test:e2e` (95개 통과)                                                                                                                                                                                                                                | 0    | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)          | true     | none     |
| SPEC-0013-TSK-0001-EV-0014 | SPEC-0013-AC-0007                                                                             | SPEC-0013-PLAN-0001-WU-0004 | automated   | 커밋 `857925c678`, 시험 데이터                                                           | Vitest               | `npm run lint`, `npm run typecheck`, `npm run test:unit` (128개 통과), `npm run test:integration` (24개 통과), `npm run test:contracts` (6개 통과), `npm run validate:config-contracts`, `npm run build:ci`, `npm run verify:export`, `npm run validate:docs` | 0    | PASS    | [entry-layout.unit.test.tsx](../../../../tests/unit/entry-layout.unit.test.tsx)     | true     | none     |
| SPEC-0013-TSK-0001-EV-0015 | SPEC-0013-AC-0008                                                                             | SPEC-0013-PLAN-0001-WU-0005 | automated   | 커밋 `697cbac288`을 빌드한 `out/`                                                        | Playwright, Chromium | `npm run test:e2e` (97개 통과)                                                                                                                                                                                                                                | 0    | PASS    | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)    | true     | none     |
| SPEC-0013-TSK-0001-EV-0016 | SPEC-0013-AC-0008                                                                             | SPEC-0013-PLAN-0001-WU-0005 | automated   | 커밋 `697cbac288`, 시험 데이터                                                           | Vitest               | `npm run lint`, `npm run typecheck`, `npm run test:unit` (136개 통과), `npm run test:integration` (24개 통과), `npm run test:contracts` (6개 통과), `npm run validate:config-contracts`, `npm run build:ci`, `npm run verify:export`, `npm run validate:docs` | 0    | PASS    | [profile-layout.unit.test.tsx](../../../../tests/unit/profile-layout.unit.test.tsx) | true     | none     |
| SPEC-0013-TSK-0001-EV-0017 | SPEC-0013-AC-0008                                                                             | SPEC-0013-PLAN-0001-WU-0005 | automated   | 커밋 `8c3ecd02b2`를 빌드한 `out/`                                                        | Playwright, Chromium | `npm run test:e2e` (101개 통과)                                                                                                                                                                                                                               | 0    | PASS    | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)    | true     | none     |
| SPEC-0013-TSK-0001-EV-0018 | SPEC-0013-AC-0008                                                                             | SPEC-0013-PLAN-0001-WU-0005 | automated   | 커밋 `8c3ecd02b2`, 시험 데이터                                                           | Vitest               | `npm run lint`, `npm run typecheck`, `npm run test:unit` (137개 통과), `npm run test:integration` (24개 통과), `npm run test:contracts` (6개 통과), `npm run validate:config-contracts`, `npm run build:ci`, `npm run verify:export`, `npm run validate:docs` | 0    | PASS    | [profile-layout.unit.test.tsx](../../../../tests/unit/profile-layout.unit.test.tsx) | true     | none     |

##### Resolution Links

없습니다. 실패한 검사가 없습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0013-AC-0001 | undecided | pending    | SPEC-0013-TSK-0001-EV-0001 | none     | none        | SPEC-0013-TSK-0001 | none          |
| SPEC-0013-AC-0002 | undecided | pending    | SPEC-0013-TSK-0001-EV-0001 | none     | none        | SPEC-0013-TSK-0001 | none          |
| SPEC-0013-AC-0003 | undecided | pending    | SPEC-0013-TSK-0001-EV-0001 | none     | none        | SPEC-0013-TSK-0001 | none          |
| SPEC-0013-AC-0004 | undecided | pending    | SPEC-0013-TSK-0001-EV-0002 | none     | none        | SPEC-0013-TSK-0001 | none          |
| SPEC-0013-AC-0005 | undecided | pending    | SPEC-0013-TSK-0001-EV-0003 | none     | none        | SPEC-0013-TSK-0001 | none          |
| SPEC-0013-AC-0006 | undecided | pending    | SPEC-0013-TSK-0001-EV-0003 | none     | none        | SPEC-0013-TSK-0001 | none          |
| SPEC-0013-AC-0007 | undecided | pending    | SPEC-0013-TSK-0001-EV-0004 | none     | none        | SPEC-0013-TSK-0001 | none          |
| SPEC-0013-AC-0008 | undecided | pending    | SPEC-0013-TSK-0001-EV-0005 | none     | none        | SPEC-0013-TSK-0001 | none          |
| SPEC-0013-AC-0009 | undecided | pending    | SPEC-0013-TSK-0001-EV-0005 | none     | none        | SPEC-0013-TSK-0001 | none          |
| SPEC-0013-AC-0010 | undecided | pending    | SPEC-0013-TSK-0001-EV-0006 | none     | none        | SPEC-0013-TSK-0001 | none          |

##### Remaining Conditions

모든 기준이 남아 있습니다.

#### Handoff

##### Promotion Receipt

마지막 작업 단위를 마칠 때 이 Task가 Plan의 Promotion Map을 따라 기록합니다.

##### Next Owner

이슈 151번의 부품이 든 디자인 시스템 버전이 나오면 `frontend-implementer`가 `SPEC-0013-PLAN-0001-WU-0001`의 연재 카드부터 이어서 진행합니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0013-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0013](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
