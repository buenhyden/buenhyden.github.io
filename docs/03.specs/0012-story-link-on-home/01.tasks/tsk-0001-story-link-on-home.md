---
title: "홈의 이야기 링크 실행"
version: "1.0.0"
type: "sdlc/task"
status: "completed"
owner: "frontend-implementer"
updated: "2026-12-29"
artifact_id: "SPEC-0012-TSK-0001"
parent_ids: ["SPEC-0012-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "blog"
  layer: "product"
adoption: "Approved by the operator on 2026-12-25: 이야기 링크의 Spec과 Plan은 앞서 여쭌 대로 승인"
---

# 홈의 이야기 링크 실행

## 문서 개요

### 목적과 독자

SPEC-0012의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위 하나의 유일한 실행 기록입니다. `main` 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `4713977314` (`dev`)
- 승인: 운영자의 2026-12-25 지시 "이야기 링크의 Spec과 Plan은 앞서 여쭌 대로 승인". 바로 앞의 질문은 두 Spec과 Plan을 표에 적은 문구와 함께 승인하고 로컬 브랜치에서 구현을 시작할지를 물었습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0012-PLAN-0001-WU-0001`을 수행해 SPEC-0012의 기준 세 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 홈의 표지와 링크, 이야기 페이지의 검색 설정, 사이트맵 생성기와 시험 기간의 테스트를 읽고 초안을 썼습니다.
- 링크: 홈의 표지 아래, 최근 글 앞에 이야기로 가는 글자 링크를 두었습니다.
- 검색: 이야기 페이지의 `noindex`를 빼고 사이트맵에 두 언어의 주소를 넣었습니다.
- 테스트: 시험 기간의 계약을 확인하던 테스트를 새 계약에 맞게 고쳤습니다.
- 문서: `DESIGN.md`, `PRODUCT.md`와 GDE-0002가 새 상태를 설명합니다.

##### Blockers and Decisions

- 리뷰 뒤에 Spec의 두 문장을 실제에 맞췄습니다. 루트 `/`도 링크를 보여 주고, 링크의 글자는 "전체 보기"의 고정폭 글꼴이 아니라 본문 글꼴입니다.
- Plan의 쓰기 범위에 GDE-0002와 `StoryView.tsx`의 주석을 더했습니다. 동작은 늘지 않았습니다.
- 운영자가 정할 일: 이야기의 배움, 여행, 문화 버튼은 아직 글이 없는 목록을 엽니다. SPEC-0010이 홈으로 넓힐 때 함께 정하기로 한 일입니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                | Work Unit                   | Method    | Input                                                                                                                     | Tool and Config                                                                                                                                                                     | Command                                                                                                         | Exit | Result  | Location                                                                   | Required | Resolves                   |
| -------------------------- | ------------------------------------------------------- | --------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---- | ------- | -------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0012-TSK-0001-EV-0001 | SPEC-0012-AC-0001, SPEC-0012-AC-0002, SPEC-0012-AC-0003 | SPEC-0012-PLAN-0001-WU-0001 | automated | 빌드한 `out/`                                                                                                             | Playwright, Chromium                                                                                                                                                                | `npm run test:e2e`                                                                                              | none | NOT_RUN | none                                                                       | true     | none                       |
| SPEC-0012-TSK-0001-EV-0002 | SPEC-0012-AC-0002, SPEC-0012-AC-0003                    | SPEC-0012-PLAN-0001-WU-0001 | automated | `out/`                                                                                                                    | Next.js, 내보내기 검사                                                                                                                                                              | `npm run build`, `npm run verify:export`                                                                        | none | NOT_RUN | none                                                                       | true     | none                       |
| SPEC-0012-TSK-0001-EV-0003 | SPEC-0012-AC-0001, SPEC-0012-AC-0002, SPEC-0012-AC-0003 | SPEC-0012-PLAN-0001-WU-0001 | automated | 커밋 `4ccc9ac876`. 리뷰 전의 변경을 빌드한 `out/`. 리뷰 뒤에는 문서만 바뀜                                                | Playwright, Chromium                                                                                                                                                                | `npm run test:e2e` (91개 통과)                                                                                  | 0    | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts) | true     | SPEC-0012-TSK-0001-EV-0001 |
| SPEC-0012-TSK-0001-EV-0004 | SPEC-0012-AC-0002, SPEC-0012-AC-0003                    | SPEC-0012-PLAN-0001-WU-0001 | automated | 커밋 `4ccc9ac876`. 리뷰 전의 변경                                                                                         | Next.js, 내보내기 검사                                                                                                                                                              | `npm run build`, `npm run verify:export`, `npm run lint`, `npm run typecheck`, `npm run test:unit` (108개 통과) | 0    | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts) | true     | SPEC-0012-TSK-0001-EV-0002 |
| SPEC-0012-TSK-0001-EV-0005 | SPEC-0012-AC-0001                                       | SPEC-0012-PLAN-0001-WU-0001 | automated | 커밋 `4ccc9ac876`. 리뷰 전의 변경을 빌드한 `out/`의 두 언어 홈, 375px과 1440px, 낮과 밤                                   | Edge, axe 임시 스크립트. 링크 하나, 높이 44px, 이야기 이미지 요청 0개, JavaScript 없이 동작. 링크에는 위반이 없고, 디자인 시스템 3.4.0의 카드 이름 위반 하나만 남음(3.5.0에서 고침) | `node link2.mjs` (저장소 밖의 임시 스크립트)                                                                    | 0    | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts) | true     | none                       |
| SPEC-0012-TSK-0001-EV-0006 | SPEC-0012-AC-0001, SPEC-0012-AC-0002, SPEC-0012-AC-0003 | SPEC-0012-PLAN-0001-WU-0001 | review    | 커밋 `4ccc9ac876`. 리뷰 전의 변경 (변경 요청: 문서와 증거. 코드 지적 없음)                                                | 읽기 전용 리뷰 에이전트                                                                                                                                                             | none                                                                                                            | none | FAIL    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts) | true     | none                       |
| SPEC-0012-TSK-0001-EV-0007 | SPEC-0012-AC-0001, SPEC-0012-AC-0002, SPEC-0012-AC-0003 | SPEC-0012-PLAN-0001-WU-0001 | automated | 커밋 `4ccc9ac876`. 리뷰를 반영한 문서                                                                                     | 문서 검사                                                                                                                                                                           | `npm run validate:docs`                                                                                         | 0    | PASS    | [plan.md](../plan.md)                                                      | true     | none                       |
| SPEC-0012-TSK-0001-EV-0008 | SPEC-0012-AC-0001, SPEC-0012-AC-0002, SPEC-0012-AC-0003 | SPEC-0012-PLAN-0001-WU-0001 | review    | 커밋 `4ccc9ac876`. 리뷰를 반영한 변경 (조건부 승인. 조건은 문서 검사의 기록과 남은 접근성 위반의 표시이며 이 Task에 적음) | 읽기 전용 리뷰 에이전트                                                                                                                                                             | none                                                                                                            | none | PASS    | [spec.md](../spec.md)                                                      | true     | SPEC-0012-TSK-0001-EV-0006 |

##### Resolution Links

EV-0003이 EV-0001을, EV-0004가 EV-0002를, EV-0008이 EV-0006을 해결합니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent | Acceptance | Evidence                   | Decision                                                                         | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------ | ---------- | -------------------------- | -------------------------------------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0012-AC-0001 | accept | accepted   | SPEC-0012-TSK-0001-EV-0003 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0012-TSK-0001 | none          |
| SPEC-0012-AC-0002 | accept | accepted   | SPEC-0012-TSK-0001-EV-0004 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0012-TSK-0001 | none          |
| SPEC-0012-AC-0003 | accept | accepted   | SPEC-0012-TSK-0001-EV-0003 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0012-TSK-0001 | none          |

##### Remaining Conditions

- 운영자가 2026-12-29에 세 기준을 수용했습니다. 이 행은 이 기록을 담은 PR이 병합될 때 효력이 생깁니다.
- 홈의 axe에는 이 변경과 무관한 위반이 하나 남습니다. 표지 아래 카드의 이름(`label-content-name-mismatch`)이며, 디자인 시스템 3.5.0을 받으면 사라집니다.
- 홈의 숫자 "0"은 낮 화면에서 대비가 4.5:1보다 낮습니다(3.12~4.10:1). 공개된 사이트에도 같은 문제가 있고, 이 링크와 무관하므로 따로 고칩니다.
- Safari, Firefox와 실제 휴대폰은 확인하지 않았습니다.

#### Handoff

##### Promotion Receipt

| Meaning                          | Owner                                | Disposition | Target           | Consumer Update                                                                              | Verification            | Accepted By | Residual |
| -------------------------------- | ------------------------------------ | ----------- | ---------------- | -------------------------------------------------------------------------------------------- | ----------------------- | ----------- | -------- |
| 표지 아래의 링크와 이야기의 자리 | [DESIGN.md](../../../../DESIGN.md)   | promoted    | `DESIGN.md`      | none                                                                                         | `npm run validate:docs` | operator    | none     |
| 이야기 페이지의 주소와 검색 공개 | [PRODUCT.md](../../../../PRODUCT.md) | promoted    | `PRODUCT.md` 2절 | [GDE-0002](../../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) | `npm run validate:docs` | operator    | none     |

##### Next Owner

없습니다. 패키지는 퇴역을 기다립니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0012-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0012](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
