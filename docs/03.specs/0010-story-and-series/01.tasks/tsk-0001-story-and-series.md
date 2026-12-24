---
title: "시험 이야기 페이지와 늘어나는 글 실행"
version: "0.6.0"
type: "sdlc/task"
status: "in-progress"
owner: "frontend-implementer"
updated: "2026-12-24"
artifact_id: "SPEC-0010-TSK-0001"
parent_ids: ["SPEC-0010-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "blog"
  layer: "product"
adoption: "Approved by the operator on 2026-12-24: 블로그 SPEC-0010의 Spec과 Plan을 승인해 feature/story-and-series에서 구현을 시작"
---

# 시험 이야기 페이지와 늘어나는 글 실행

## 문서 개요

### 목적과 독자

SPEC-0010의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

세 작업 단위의 유일한 실행 기록입니다. `main` 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `3558aae1ad` (`dev`)
- 승인: 운영자의 2026-12-24 지시 "블로그 SPEC-0010의 Spec과 Plan을 승인해 feature/story-and-series에서 구현을 시작"

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0010-PLAN-0001-WU-0001`, `SPEC-0010-PLAN-0001-WU-0002`, `SPEC-0010-PLAN-0001-WU-0003`을 수행해 SPEC-0010의 기준 여덟 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 현재 화면, 설치된 디자인 시스템 3.3.1의 컴포넌트, 이미지 검사와 이야기 이미지의 크기를 확인하고 초안을 썼습니다.
- 목록: 아카이브가 한 쪽에 12편을 보여 주고 쪽 번호를 주소의 `page`에 남깁니다. 범위를 넘는 값은 가장 가까운 쪽으로 바꿉니다.
- 시리즈: 글 아래에 `SeriesDigestBox`를 두고, 홈과 글의 순서를 `1/4`로 적습니다. 발행된 글만 셉니다.
- 화면 전환: 목록 카드의 사진과 제목이 글의 머리로 이어집니다.
- 이야기 페이지: `/ko/story/`와 `/en/story/`에 여섯 장면을 만들었습니다. 변환한 이미지 280개(17MB)를 `public/images/parallax/story/`에 두고, 다른 페이지가 무거워지지 않게 목록을 `story-manifest.json`으로 나눴습니다. 이미지에 EXIF, XMP, IPTC 정보가 없는 것을 확인했습니다.
- 세로 태블릿: 디자인 시스템 3.3.1에서는 글이 창틀과 언덕 위에 놓입니다. `globals.css`에 글을 왼쪽 위로 옮기는 임시 규칙을 두고, 다섯 번째 장면의 초점을 옮겼습니다. 디자인 시스템이 고치면 지웁니다.
- 문서: `DESIGN.md`, `PRODUCT.md`, GDE-0001과 GDE-0002에 새 화면과 규칙을 적었습니다.

##### Blockers and Decisions

- 배움, 여행, 문화의 버튼은 아직 글이 없는 목록을 엽니다. 시험 페이지에서는 그대로 두고, 홈으로 넓힐지 정할 때 함께 정합니다.
- REQ-0006-IF-0004의 문장과 두 번째 장면의 영어 문구는 운영자가 2026-12-24에 승인해 고쳤습니다. 승인한 말: "블로그의 REQ-0006-IF-0004 문장과 두 번째 장면의 영어 문구를 권장안대로 고치고, feature/story-and-series를 푸시해 dev로 PR을 만들어 검사를 통과하면 병합".

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                                                      | Work Unit                   | Method      | Input                                                                                                          | Tool and Config                                   | Command                                                                                                                                                            | Exit | Result  | Location                                                                          | Required | Resolves                   |
| -------------------------- | --------------------------------------------------------------------------------------------- | --------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ------- | --------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0010-TSK-0001-EV-0001 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | automated   | 빌드한 `out/`                                                                                                  | Playwright, Chromium                              | `npm run test:e2e`                                                                                                                                                 | none | NOT_RUN | none                                                                              | true     | none                       |
| SPEC-0010-TSK-0001-EV-0002 | SPEC-0010-AC-0005, SPEC-0010-AC-0006, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-WU-0001 | automated   | `src/`, `tests/unit/`                                                                                          | ESLint, hy-ds-guard, tsc, Vitest                  | `npm run lint`, `npm run typecheck`, `npm run test:unit`                                                                                                           | none | NOT_RUN | none                                                                              | true     | none                       |
| SPEC-0010-TSK-0001-EV-0003 | SPEC-0010-AC-0002, SPEC-0010-AC-0004, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-WU-0002 | automated   | `public/images/`, `out/`                                                                                       | Next.js, 내보내기 검사                            | `npm run build`, `npm run verify:export`, `npm run validate:boundary`                                                                                              | none | NOT_RUN | none                                                                              | true     | none                       |
| SPEC-0010-TSK-0001-EV-0004 | SPEC-0010-AC-0008                                                                             | SPEC-0010-PLAN-0001-WU-0003 | observation | 낮과 밤의 화면                                                                                                 | 운영자                                            | none                                                                                                                                                               | none | NOT_RUN | none                                                                              | true     | none                       |
| SPEC-0010-TSK-0001-EV-0005 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | automated   | 빌드한 `out/`                                                                                                  | Playwright, Chromium                              | `npm run test:e2e`와 같은 파일을 둘로 나눠 실행 (81개 통과, 새 26개)                                                                                               | 0    | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)        | true     | SPEC-0010-TSK-0001-EV-0001 |
| SPEC-0010-TSK-0001-EV-0006 | SPEC-0010-AC-0005, SPEC-0010-AC-0006, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-WU-0001 | automated   | `src/`, `tests/`                                                                                               | ESLint, hy-ds-guard, tsc, Vitest                  | `npm run lint`, `npm run typecheck`, `npx vitest run` (135개 통과)                                                                                                 | 0    | PASS    | [growing-lists.unit.test.tsx](../../../../tests/unit/growing-lists.unit.test.tsx) | true     | SPEC-0010-TSK-0001-EV-0002 |
| SPEC-0010-TSK-0001-EV-0007 | SPEC-0010-AC-0002, SPEC-0010-AC-0004, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-WU-0002 | automated   | `public/images/`, `out/`                                                                                       | Next.js, 내보내기 검사                            | `npm run build`, `npm run verify:export` (HTML 100개, 이미지 1,178개), `npm run validate:boundary`                                                                 | 0    | PASS    | [story-manifest.json](../../../../src/generated/story-manifest.json)              | true     | SPEC-0010-TSK-0001-EV-0003 |
| SPEC-0010-TSK-0001-EV-0008 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | review      | 커밋 `36b860bd9a`와 `ea5e9c3393`의 변경 (변경 요청: 영어 이야기와 화면 전환의 검사가 없고 이 기록이 비어 있음) | 읽기 전용 리뷰 에이전트                           | none                                                                                                                                                               | none | FAIL    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)        | true     | none                       |
| SPEC-0010-TSK-0001-EV-0009 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | review      | 커밋 `c25aae2cfc`의 변경 (조건부 승인: 요구사항 문장의 승인과 이 행의 기록)                                    | 읽기 전용 리뷰 에이전트                           | none                                                                                                                                                               | none | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)        | true     | SPEC-0010-TSK-0001-EV-0008 |
| SPEC-0010-TSK-0001-EV-0010 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | automated   | 재리뷰의 태블릿 지적을 고친 작업 트리                                                                          | Next.js, Playwright, Vitest, ESLint               | `npm run build`, `npm run verify:export`, `npm run test:e2e`와 같은 파일을 둘로 나눠 실행 (89개 통과, 새 34개), `npx vitest run` (135개 통과), `npm run lint`      | 0    | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)        | true     | none                       |
| SPEC-0010-TSK-0001-EV-0011 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | review      | 커밋 `c25aae2cfc`부터 `2d84c40df7`까지의 변경 (승인)                                                           | 읽기 전용 리뷰 에이전트                           | none                                                                                                                                                               | none | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)        | true     | none                       |
| SPEC-0010-TSK-0001-EV-0012 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | automated   | 커밋 `2d84c40df7`, 그리고 문서 링크를 고친 작업 트리                                                           | Next.js, Playwright, Vitest, 경계 검사, 문서 검사 | `npm run build`, `npm run verify:export`, Playwright 89개, `npx vitest run` 135개, `npm run validate:boundary`, `node scripts/validation/validate-cross-links.mjs` | 0    | PASS    | [story-manifest.json](../../../../src/generated/story-manifest.json)              | true     | none                       |

##### Resolution Links

`EV-0005`부터 `EV-0007`은 초안의 `NOT_RUN` 행을 실제로 실행한 결과입니다. `EV-0008`의 지적은 고쳤습니다. 영어 이야기의 검사를 더하자 세로 태블릿에서 글이 창틀을 가로지르는 결함이 나왔고, 함께 고쳤습니다. `EV-0009`는 같은 리뷰어의 재리뷰입니다. 거기서 나온 폭 744px과 높이 954px의 태블릿 지적은 `EV-0010`에서 고쳤고, `EV-0011`에서 리뷰어가 확인했습니다. PR의 첫 CI는 `DESIGN.md`의 문서 링크 때문에 실패해 링크를 고쳤습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0010-AC-0001 | undecided | pending    | SPEC-0010-TSK-0001-EV-0012 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0002 | undecided | pending    | SPEC-0010-TSK-0001-EV-0012 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0003 | undecided | pending    | SPEC-0010-TSK-0001-EV-0012 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0004 | undecided | pending    | SPEC-0010-TSK-0001-EV-0012 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0005 | undecided | pending    | SPEC-0010-TSK-0001-EV-0006 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0006 | undecided | pending    | SPEC-0010-TSK-0001-EV-0006 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0007 | undecided | pending    | SPEC-0010-TSK-0001-EV-0012 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0008 | undecided | pending    | SPEC-0010-TSK-0001-EV-0004 | none     | none        | SPEC-0010-TSK-0001 | none          |

##### Remaining Conditions

운영자가 이야기 페이지를 보고 홈으로 넓힐지 정하는 일(AC-0008)과 기준의 수용이 남아 있습니다. Safari, Firefox, 실제 휴대폰과 화면 읽기 기능은 확인하지 않았습니다.

#### Handoff

##### Promotion Receipt

작업을 마칠 때 이 Task가 Plan의 Promotion Map을 따라 기록합니다.

##### Next Owner

운영자가 화면을 보고 AC-0008을 정합니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0010-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0010](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
