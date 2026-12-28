---
title: "시험 이야기 페이지와 늘어나는 글 실행"
version: "1.0.0"
type: "sdlc/task"
status: "completed"
owner: "frontend-implementer"
updated: "2026-12-29"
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
- 위의 버튼은 이제 글이 있는 주제에만 보입니다(`src/components/StoryView.tsx`).
- REQ-0006-IF-0004의 문장과 두 번째 장면의 영어 문구는 운영자가 2026-12-24에 승인해 고쳤습니다. 승인한 말: "블로그의 REQ-0006-IF-0004 문장과 두 번째 장면의 영어 문구를 권장안대로 고치고, feature/story-and-series를 푸시해 dev로 PR을 만들어 검사를 통과하면 병합".

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                                                      | Work Unit                   | Method      | Input                                                                                                                                   | Tool and Config                   | Command                                                                                            | Exit | Result  | Location                                                                          | Required | Resolves                   |
| -------------------------- | --------------------------------------------------------------------------------------------- | --------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------- | ---- | ------- | --------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0010-TSK-0001-EV-0001 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | automated   | 빌드한 `out/`                                                                                                                           | Playwright, Chromium              | `npm run test:e2e`                                                                                 | none | NOT_RUN | none                                                                              | true     | none                       |
| SPEC-0010-TSK-0001-EV-0002 | SPEC-0010-AC-0005, SPEC-0010-AC-0006, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-WU-0001 | automated   | `src/`, `tests/unit/`                                                                                                                   | ESLint, hy-ds-guard, tsc, Vitest  | `npm run lint`, `npm run typecheck`, `npm run test:unit`                                           | none | NOT_RUN | none                                                                              | true     | none                       |
| SPEC-0010-TSK-0001-EV-0003 | SPEC-0010-AC-0002, SPEC-0010-AC-0004, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-WU-0002 | automated   | `public/images/`, `out/`                                                                                                                | Next.js, 내보내기 검사            | `npm run build`, `npm run verify:export`, `npm run validate:boundary`                              | none | NOT_RUN | none                                                                              | true     | none                       |
| SPEC-0010-TSK-0001-EV-0004 | SPEC-0010-AC-0008                                                                             | SPEC-0010-PLAN-0001-WU-0003 | observation | 낮과 밤의 화면                                                                                                                          | 운영자                            | none                                                                                               | none | NOT_RUN | none                                                                              | true     | none                       |
| SPEC-0010-TSK-0001-EV-0005 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | review      | 커밋 `6a5c59aeb0`와 `cecc8fb70c`의 변경 (변경 요청)                                                                                     | 읽기 전용 리뷰 에이전트           | none                                                                                               | none | FAIL    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)        | true     | none                       |
| SPEC-0010-TSK-0001-EV-0006 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | automated   | 커밋 `4b7f5212bb`를 빌드한 `out/`                                                                                                       | Playwright, Chromium              | `npm run test:e2e`와 같은 파일을 둘로 나눠 실행 (89개 통과, 새 34개)                               | 0    | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)        | true     | SPEC-0010-TSK-0001-EV-0001 |
| SPEC-0010-TSK-0001-EV-0007 | SPEC-0010-AC-0005, SPEC-0010-AC-0006, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-WU-0001 | automated   | 커밋 `4b7f5212bb`의 `src/`, `tests/`                                                                                                    | ESLint, hy-ds-guard, tsc, Vitest  | `npm run lint`, `npm run typecheck`, `npx vitest run` (135개 통과)                                 | 0    | PASS    | [growing-lists.unit.test.tsx](../../../../tests/unit/growing-lists.unit.test.tsx) | true     | SPEC-0010-TSK-0001-EV-0002 |
| SPEC-0010-TSK-0001-EV-0008 | SPEC-0010-AC-0002, SPEC-0010-AC-0004, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-WU-0002 | automated   | 커밋 `4b7f5212bb`의 `public/images/`와 빌드한 `out/`                                                                                    | Next.js, 내보내기 검사, 경계 검사 | `npm run build`, `npm run verify:export` (HTML 100개, 이미지 1,178개), `npm run validate:boundary` | 0    | PASS    | [story-manifest.json](../../../../src/generated/story-manifest.json)              | true     | SPEC-0010-TSK-0001-EV-0003 |
| SPEC-0010-TSK-0001-EV-0009 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | review      | 커밋 `4b7f5212bb`의 변경 (승인)                                                                                                         | 읽기 전용 리뷰 에이전트           | none                                                                                               | none | PASS    | [story-and-series.spec.ts](../../../../tests/e2e/story-and-series.spec.ts)        | true     | SPEC-0010-TSK-0001-EV-0005 |
| SPEC-0010-TSK-0001-EV-0010 | SPEC-0010-AC-0008                                                                             | SPEC-0010-PLAN-0001-WU-0003 | observation | 커밋 `c7751c3778`에 기록한 운영자의 2026-12-25 결정 "이야기를 첫 화면으로 넓힐지는 권장 사항으로" (홈의 표지는 그대로 두고 링크만 더함) | 운영자                            | none                                                                                               | none | PASS    | [spec.md](../../0012-story-link-on-home/spec.md)                                  | true     | SPEC-0010-TSK-0001-EV-0004 |

##### Resolution Links

`EV-0006`부터 `EV-0008`은 초안의 `NOT_RUN` 행을 실제로 실행한 결과입니다. `EV-0005`의 첫 리뷰는 영어 이야기와 화면 전환의 검사가 없고 이 기록이 비어 있다고 지적했습니다. 영어 검사를 더하자 세로 태블릿에서 글이 창틀을 가로지르는 결함이 나왔고, 함께 고쳤습니다. 같은 리뷰어가 두 번 더 보고 `EV-0009`에서 승인했습니다.

리뷰와 브라우저 검사는 PR #201의 커밋에서 했습니다. 그 PR은 Task의 상태 단계를 건너뛰고 커밋한 증거 행의 형식을 고쳐 CI의 이력 검사를 통과하지 못했습니다. 그래서 같은 내용을 단계에 맞게 새 브랜치에 다시 커밋했습니다. `4b7f5212bb`의 `src/`, `tests/`, `public/`은 PR #201의 마지막 커밋 `51c48c4cde`와 같습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent | Acceptance | Evidence                   | Decision                                                                         | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------ | ---------- | -------------------------- | -------------------------------------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0010-AC-0001 | accept | accepted   | SPEC-0010-TSK-0001-EV-0006 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0002 | accept | accepted   | SPEC-0010-TSK-0001-EV-0006 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0003 | accept | accepted   | SPEC-0010-TSK-0001-EV-0006 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0004 | accept | accepted   | SPEC-0010-TSK-0001-EV-0008 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0005 | accept | accepted   | SPEC-0010-TSK-0001-EV-0007 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0006 | accept | accepted   | SPEC-0010-TSK-0001-EV-0007 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0007 | accept | accepted   | SPEC-0010-TSK-0001-EV-0006 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0008 | accept | accepted   | SPEC-0010-TSK-0001-EV-0010 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답) | operator    | SPEC-0010-TSK-0001 | none          |

##### Remaining Conditions

- 운영자가 2026-12-29에 여덟 기준을 수용했습니다. 이 행은 이 기록을 담은 PR이 병합될 때 효력이 생깁니다.
- AC-0002의 `noindex`와 사이트맵 제외는 시험 기간의 조건입니다. 그때 충족했고, 이후 SPEC-0012가 검색 공개로 바꿨습니다.
- Safari, Firefox, 실제 휴대폰과 화면 읽기 기능은 확인하지 않았습니다.

#### Handoff

##### Promotion Receipt

| Meaning                                     | Owner                                                                    | Disposition | Target                                                | Consumer Update | Verification            | Accepted By | Residual |
| ------------------------------------------- | ------------------------------------------------------------------------ | ----------- | ----------------------------------------------------- | --------------- | ----------------------- | ----------- | -------- |
| 표지와 이야기, 이미지의 규칙                | [DESIGN.md](../../../../DESIGN.md)                                       | promoted    | `DESIGN.md`                                           | none            | `npm run validate:docs` | operator    | none     |
| 이야기 페이지의 주소와 검색 제외            | [PRODUCT.md](../../../../PRODUCT.md)                                     | promoted    | `PRODUCT.md` 2절. 검색 제외는 SPEC-0012가 공개로 바꿈 | none            | `npm run validate:docs` | operator    | none     |
| 이야기 이미지를 가져오고 장면을 고치는 방법 | [GDE-0001](../../../05.operations/01.guides/0001-design-system-usage.md) | promoted    | `GDE-0001`                                            | none            | `npm run validate:docs` | operator    | none     |

##### Next Owner

없습니다. 패키지는 퇴역을 기다립니다.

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
