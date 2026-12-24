---
title: "시험 이야기 페이지와 늘어나는 글 실행"
version: "0.2.0"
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

##### Blockers and Decisions

막힌 일은 없습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                                                      | Work Unit                   | Method      | Input                    | Tool and Config                  | Command                                                               | Exit | Result  | Location | Required | Resolves |
| -------------------------- | --------------------------------------------------------------------------------------------- | --------------------------- | ----------- | ------------------------ | -------------------------------- | --------------------------------------------------------------------- | ---- | ------- | -------- | -------- | -------- |
| SPEC-0010-TSK-0001-EV-0001 | SPEC-0010-AC-0001, SPEC-0010-AC-0002, SPEC-0010-AC-0003, SPEC-0010-AC-0004, SPEC-0010-AC-0007 | SPEC-0010-PLAN-0001-WU-0002 | automated   | 빌드한 `out/`            | Playwright, Chromium             | `npm run test:e2e`                                                    | none | NOT_RUN | none     | true     | none     |
| SPEC-0010-TSK-0001-EV-0002 | SPEC-0010-AC-0005, SPEC-0010-AC-0006, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-WU-0001 | automated   | `src/`, `tests/unit/`    | ESLint, hy-ds-guard, tsc, Vitest | `npm run lint`, `npm run typecheck`, `npm run test:unit`              | none | NOT_RUN | none     | true     | none     |
| SPEC-0010-TSK-0001-EV-0003 | SPEC-0010-AC-0002, SPEC-0010-AC-0004, SPEC-0010-AC-0007                                       | SPEC-0010-PLAN-0001-WU-0002 | automated   | `public/images/`, `out/` | Next.js, 내보내기 검사           | `npm run build`, `npm run verify:export`, `npm run validate:boundary` | none | NOT_RUN | none     | true     | none     |
| SPEC-0010-TSK-0001-EV-0004 | SPEC-0010-AC-0008                                                                             | SPEC-0010-PLAN-0001-WU-0003 | observation | 낮과 밤의 화면           | 운영자                           | none                                                                  | none | NOT_RUN | none     | true     | none     |

##### Resolution Links

없습니다. 아직 실행한 검사가 없습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0010-AC-0001 | undecided | pending    | SPEC-0010-TSK-0001-EV-0001 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0002 | undecided | pending    | SPEC-0010-TSK-0001-EV-0001 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0003 | undecided | pending    | SPEC-0010-TSK-0001-EV-0001 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0004 | undecided | pending    | SPEC-0010-TSK-0001-EV-0003 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0005 | undecided | pending    | SPEC-0010-TSK-0001-EV-0002 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0006 | undecided | pending    | SPEC-0010-TSK-0001-EV-0002 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0007 | undecided | pending    | SPEC-0010-TSK-0001-EV-0001 | none     | none        | SPEC-0010-TSK-0001 | none          |
| SPEC-0010-AC-0008 | undecided | pending    | SPEC-0010-TSK-0001-EV-0004 | none     | none        | SPEC-0010-TSK-0001 | none          |

##### Remaining Conditions

모든 기준이 남아 있습니다.

#### Handoff

##### Promotion Receipt

작업을 마칠 때 이 Task가 Plan의 Promotion Map을 따라 기록합니다.

##### Next Owner

`frontend-implementer`가 `SPEC-0010-PLAN-0001-WU-0002`를 이어서 합니다.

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
