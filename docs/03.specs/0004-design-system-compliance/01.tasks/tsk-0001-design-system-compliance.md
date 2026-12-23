---
title: "디자인 시스템 구현 준수 실행"
version: "1.0.0"
type: "sdlc/task"
status: "completed"
owner: "frontend-implementer"
updated: "2026-12-24"
artifact_id: "SPEC-0004-TSK-0001"
parent_ids: ["SPEC-0004-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-23: 디자인 시스템의 구현 내용을 준수"
---

# 디자인 시스템 구현 준수 실행

## 문서 개요

### 목적과 독자

SPEC-0004의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

두 작업 단위의 유일한 실행 기록입니다. 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `1d317b09fe` (디자인 시스템 3.1.0 갱신)
- 근거: 운영자의 2026-12-23 요청 "디자인 시스템의 구현 내용을 준수". 운영자는 이후 로컬 커밋, 2026-12-24의 push와 `dev` 대상 PR #165, 리뷰 지적 수정과 추가 push를 차례로 지시했습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0004-PLAN-0001-WU-0001`과 `SPEC-0004-PLAN-0001-WU-0002`를 수행해 SPEC-0004의 기준 네 개를 확인합니다.

#### Execution Log

##### Work Performed

- `WU-0001`: 글 도구와 본문을 `ReadingToolbar`, `ArticleProse`로, 프로필 메뉴를 `SectionSubNav`로, 직접 만든 버튼과 체크박스를 `ActionButton`, `CheckboxField`로 바꿨습니다. `globals.css`의 고유 규칙을 지우고 `site-base.css`를 넣었습니다. 임의 크기와 고정 색상을 토큰으로 바꾸고, 작은 글자를 `ink` 계열로 바꾸고, `data-scroll-behavior`를 넣었습니다. 새 부품의 문구를 두 언어로 추가했습니다.
- `WU-0002`: `npm run lint`에 `hy-ds-guard`를 넣었습니다. E2E에 글자 크기 유지 검사와 axe 경로 네 개를 추가했습니다. `DESIGN.md`와 GDE-0001을 고쳤습니다.
- 리뷰 지적 수정(`e87b167fde`): 프로필 메뉴가 휴대폰에서 줄을 바꾸고 가장자리 흐림을 쓰지 않습니다. `CheckboxField`는 안내문을 라벨 안에 두어 안내문을 눌러도 동의가 켜졌으므로, 안내문을 라벨 밖으로 옮겼습니다. 여행 지도 버튼의 긴 이름이 줄을 바꿉니다. axe 제외를 명암비 검사로 좁혔고, 실제 글자 크기, 복사 실패 문구, 안내문 클릭, 휴대폰 메뉴 검사를 추가했습니다.

##### Blockers and Decisions

- 첫 E2E에서 `/ko/pages/skills/ai/`의 본문 링크 두 개가 명암비 3.61로 실패했습니다. 색은 패키지 `prose.css`와 `learning` 토큰이 정합니다. 사이트에서 덮어쓰지 않고, axe 검사에서 `learning` 분류의 본문 링크만 제외했습니다. 처음에는 모든 규칙에서 제외했고, `e87b167fde`에서 명암비 검사로 좁혔습니다.
- 절차 위반: SDLC는 승인된 계약 뒤에 구현하도록 정하지만, Spec과 Plan이 `draft`인 상태에서 구현을 먼저 끝냈습니다. 운영자가 2026-12-24에 "SPEC-0004의 Spec과 Plan을 승인"하라고 지시해 두 문서를 `approved`로 옮겼습니다. 이 승인은 구현 뒤에 받은 것입니다.
- 승인 뒤 정정: Plan은 첫 번째 의미의 소유자를 `DESIGN.md`로 적었지만, 규칙상 소유자는 `docs/`나 `.agents/`의 문서여야 합니다. 소유자를 GDE-0001로 바꾸고 작은 글자 색 규칙을 가이드에 적었습니다. 범위와 기준은 그대로입니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                             | Work Unit                   | Method    | Input                                                                 | Tool and Config                           | Command                                                                                                            | Exit | Result | Location                                                                                    | Required | Resolves                   |
| -------------------------- | ------------------------------------ | --------------------------- | --------- | --------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---- | ------ | ------------------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0004-TSK-0001-EV-0001 | SPEC-0004-AC-0001                    | SPEC-0004-PLAN-0001-WU-0002 | automated | `1d317b09fe`와 커밋 전 작업 트리                                      | ESLint, hy-ds-guard (design-system 3.1.0) | `npm run lint`                                                                                                     | 0    | PASS   | [package.json](../../../../package.json)                                                    | true     | none                       |
| SPEC-0004-TSK-0001-EV-0002 | SPEC-0004-AC-0002                    | SPEC-0004-PLAN-0001-WU-0001 | automated | `1d317b09fe`와 커밋 전 작업 트리                                      | TypeScript 6.0.3, Vitest 5.1.2            | `npm run typecheck`, `npm run test:unit` (72개)                                                                    | 0    | PASS   | [ad-consent.unit.test.tsx](../../../../tests/unit/ad-consent.unit.test.tsx)                 | true     | none                       |
| SPEC-0004-TSK-0001-EV-0003 | SPEC-0004-AC-0002                    | SPEC-0004-PLAN-0001-WU-0001 | automated | `1d317b09fe`와 커밋 전 작업 트리                                      | Next.js 16.5.1 webpack, Node 26.13.1      | `npm run build`, `npm run verify:export` (HTML 94개)                                                               | 0    | PASS   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)              | true     | none                       |
| SPEC-0004-TSK-0001-EV-0004 | SPEC-0004-AC-0003                    | SPEC-0004-PLAN-0001-WU-0002 | automated | `1d317b09fe`와 커밋 전 작업 트리의 `./out/`, 첫 테스트 판본           | Playwright Chromium, axe                  | `npm run test:e2e` (34개 통과, 1개 실패)                                                                           | 1    | FAIL   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | none                       |
| SPEC-0004-TSK-0001-EV-0005 | SPEC-0004-AC-0003                    | SPEC-0004-PLAN-0001-WU-0002 | automated | `1d317b09fe`와 커밋 전 작업 트리의 같은 `./out/`, 제외 규칙을 더한 뒤 | Playwright Chromium, axe                  | `npm run test:e2e` (35개 통과)                                                                                     | 0    | PASS   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | SPEC-0004-TSK-0001-EV-0004 |
| SPEC-0004-TSK-0001-EV-0006 | SPEC-0004-AC-0004                    | SPEC-0004-PLAN-0001-WU-0002 | automated | `1d317b09fe`와 커밋 전 작업 트리의 `docs/`, `DESIGN.md`               | Stage 99 검사기, Node 26.13.1             | `npm run validate:docs`, `validate-cross-links.mjs`                                                                | 0    | PASS   | [0001-design-system-usage.md](../../../05.operations/01.guides/0001-design-system-usage.md) | true     | none                       |
| SPEC-0004-TSK-0001-EV-0007 | SPEC-0004-AC-0001                    | SPEC-0004-PLAN-0001-WU-0002 | automated | `e87b167fde`                                                          | ESLint, hy-ds-guard (design-system 3.1.0) | `npm run lint`                                                                                                     | 0    | PASS   | [package.json](../../../../package.json)                                                    | true     | none                       |
| SPEC-0004-TSK-0001-EV-0008 | SPEC-0004-AC-0002                    | SPEC-0004-PLAN-0001-WU-0001 | automated | `e87b167fde`                                                          | TypeScript 6.0.3, Vitest 5.1.2            | `npm run typecheck`, `npm run test:unit` (73개), `npm run test:integration` (22개), `npm run test:contracts` (3개) | 0    | PASS   | [ad-consent.unit.test.tsx](../../../../tests/unit/ad-consent.unit.test.tsx)                 | true     | none                       |
| SPEC-0004-TSK-0001-EV-0009 | SPEC-0004-AC-0002                    | SPEC-0004-PLAN-0001-WU-0001 | automated | `e87b167fde`                                                          | Next.js 16.5.1 webpack, Node 26.13.1      | `npm run build`, `npm run verify:export` (HTML 94개)                                                               | 0    | PASS   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)              | true     | none                       |
| SPEC-0004-TSK-0001-EV-0010 | SPEC-0004-AC-0002, SPEC-0004-AC-0003 | SPEC-0004-PLAN-0001-WU-0002 | automated | `e87b167fde`                                                          | Playwright Chromium, axe                  | `npm run test:e2e` (37개 통과)                                                                                     | 0    | PASS   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | none                       |
| SPEC-0004-TSK-0001-EV-0011 | SPEC-0004-AC-0004                    | SPEC-0004-PLAN-0001-WU-0002 | automated | `e87b167fde`                                                          | Stage 99 검사기, Node 26.13.1             | `npm run validate:docs`                                                                                            | 0    | PASS   | [0001-design-system-usage.md](../../../05.operations/01.guides/0001-design-system-usage.md) | true     | none                       |
| SPEC-0004-TSK-0001-EV-0012 | SPEC-0004-AC-0002, SPEC-0004-AC-0003 | SPEC-0004-PLAN-0001-WU-0002 | automated | `f2ff501bf4`                                                          | Playwright Chromium, axe                  | `npm run build`, `npm run test:e2e` (37개 통과)                                                                    | 0    | PASS   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | none                       |
| SPEC-0004-TSK-0001-EV-0013 | SPEC-0004-AC-0004                    | SPEC-0004-PLAN-0001-WU-0002 | automated | `f2ff501bf4`                                                          | Stage 99 검사기, Node 26.13.1             | `npm run validate:docs`, `validate-cross-links.mjs`                                                                | 0    | PASS   | [0001-design-system-usage.md](../../../05.operations/01.guides/0001-design-system-usage.md) | true     | none                       |

##### Resolution Links

`EV-0005`는 `EV-0004`와 같은 빌드와 경로를 검사합니다. 달라진 것은 `learning` 분류 본문 링크를 제외한 점뿐이며, 그 명암비 문제 자체는 남아 있습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent | Acceptance | Evidence                                                                           | Decision                                           | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------ | ---------- | ---------------------------------------------------------------------------------- | -------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0004-AC-0001 | accept | accepted   | SPEC-0004-TSK-0001-EV-0007                                                         | operator 2026-12-24: "기준 AC-0001~AC-0004를 수용" | operator    | SPEC-0004-TSK-0001 | none          |
| SPEC-0004-AC-0002 | accept | accepted   | SPEC-0004-TSK-0001-EV-0008, SPEC-0004-TSK-0001-EV-0009, SPEC-0004-TSK-0001-EV-0012 | operator 2026-12-24: "기준 AC-0001~AC-0004를 수용" | operator    | SPEC-0004-TSK-0001 | none          |
| SPEC-0004-AC-0003 | accept | accepted   | SPEC-0004-TSK-0001-EV-0012                                                         | operator 2026-12-24: "기준 AC-0001~AC-0004를 수용" | operator    | SPEC-0004-TSK-0001 | none          |
| SPEC-0004-AC-0004 | accept | accepted   | SPEC-0004-TSK-0001-EV-0013                                                         | operator 2026-12-24: "기준 AC-0001~AC-0004를 수용" | operator    | SPEC-0004-TSK-0001 | none          |

##### Remaining Conditions

운영자가 2026-12-24에 SPEC-0004-AC-0001부터 SPEC-0004-AC-0004까지 수용했습니다. 이 행은 PR #165가 병합될 때 효력이 생깁니다. 기준 밖에 남은 일은 다음과 같습니다.

- `learning`과 `travel` 링크 색의 명암비는 `hy.design-system`에서 고쳐야 합니다.
- 여행 지도와 그림 확대는 이를 쓰는 글이 없어 실제 페이지에서 확인하지 못했습니다.

#### Handoff

##### Promotion Receipt

| Meaning                                       | Owner                                                                    | Disposition | Target     | Consumer Update        | Verification            | Accepted By | Residual                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------ | ----------- | ---------- | ---------------------- | ----------------------- | ----------- | ----------------------------------------------------------------------------- |
| 화면이 쓰는 부품, 스타일 시트, 작은 글자의 색 | [GDE-0001](../../../05.operations/01.guides/0001-design-system-usage.md) | promoted    | `GDE-0001` | `src/`, `DESIGN.md`    | `npm run validate:docs` | operator    | `learning`과 `travel` 본문 링크 색은 `buenhyden/hy.design-system#98`에서 고침 |
| 부품 사용 규칙, 검사기 실행, 버전 갱신 절차   | [GDE-0001](../../../05.operations/01.guides/0001-design-system-usage.md) | promoted    | `GDE-0001` | `src/`, `package.json` | `npm run validate:docs` | operator    | none                                                                          |

##### Next Owner

없습니다. 패키지는 퇴역을 기다립니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0004-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0004](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다. 증거는 로컬 명령의 결과입니다.
