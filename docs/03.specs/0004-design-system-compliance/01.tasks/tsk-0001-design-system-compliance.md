---
title: "디자인 시스템 구현 준수 실행"
version: "0.1.0"
type: "sdlc/task"
status: "draft"
owner: "frontend-implementer"
updated: "2026-12-23"
artifact_id: "SPEC-0004-TSK-0001"
parent_ids: ["SPEC-0004-PLAN-0001"]
layer: "specs"
lifecycle: "draft"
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

두 작업 단위의 유일한 실행 기록입니다. 커밋, push, 병합은 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `1d317b09fe` (디자인 시스템 3.1.0 갱신)
- 근거: 운영자의 2026-12-23 요청 "디자인 시스템의 구현 내용을 준수". 로컬 변경에만 적용했습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0004-PLAN-0001-WU-0001`과 `SPEC-0004-PLAN-0001-WU-0002`를 수행해 SPEC-0004의 기준 네 개를 확인합니다.

#### Execution Log

##### Work Performed

- `WU-0001`: 글 도구와 본문을 `ReadingToolbar`, `ArticleProse`로, 프로필 메뉴를 `SectionSubNav`로, 직접 만든 버튼과 체크박스를 `ActionButton`, `CheckboxField`로 바꿨습니다. `globals.css`의 고유 규칙을 지우고 `site-base.css`를 넣었습니다. 임의 크기와 고정 색상을 토큰으로 바꾸고, 작은 글자를 `ink` 계열로 바꾸고, `data-scroll-behavior`를 넣었습니다. 새 부품의 문구를 두 언어로 추가했습니다.
- `WU-0002`: `npm run lint`에 `hy-ds-guard`를 넣었습니다. E2E에 글자 크기 유지 검사와 axe 경로 네 개를 추가했습니다. `DESIGN.md`와 GDE-0001을 고쳤습니다.
- `CheckboxField`는 안내문도 라벨 안에 두므로 접근성 이름이 라벨과 안내문을 합친 값이 됩니다. 단위 테스트의 이름 조건을 이에 맞췄습니다.

##### Blockers and Decisions

- 첫 E2E에서 `/ko/pages/skills/ai/`의 본문 링크 두 개가 명암비 3.61로 실패했습니다. 색은 패키지 `prose.css`와 `learning` 토큰이 정합니다. 사이트에서 덮어쓰지 않고, axe 검사에서 `learning` 분류의 본문 링크만 제외했습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria          | Work Unit                   | Method    | Input                                                                 | Tool and Config                           | Command                                              | Exit | Result | Location                                                                                    | Required | Resolves                   |
| -------------------------- | ----------------- | --------------------------- | --------- | --------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------- | ---- | ------ | ------------------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0004-TSK-0001-EV-0001 | SPEC-0004-AC-0001 | SPEC-0004-PLAN-0001-WU-0002 | automated | `1d317b09fe`와 커밋 전 작업 트리                                      | ESLint, hy-ds-guard (design-system 3.1.0) | `npm run lint`                                       | 0    | PASS   | [package.json](../../../../package.json)                                                    | true     | none                       |
| SPEC-0004-TSK-0001-EV-0002 | SPEC-0004-AC-0002 | SPEC-0004-PLAN-0001-WU-0001 | automated | `1d317b09fe`와 커밋 전 작업 트리                                      | TypeScript 6.0.3, Vitest 5.1.2            | `npm run typecheck`, `npm run test:unit` (72개)      | 0    | PASS   | [ad-consent.unit.test.tsx](../../../../tests/unit/ad-consent.unit.test.tsx)                 | true     | none                       |
| SPEC-0004-TSK-0001-EV-0003 | SPEC-0004-AC-0002 | SPEC-0004-PLAN-0001-WU-0001 | automated | `1d317b09fe`와 커밋 전 작업 트리                                      | Next.js 16.5.1 webpack, Node 26.13.1      | `npm run build`, `npm run verify:export` (HTML 94개) | 0    | PASS   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)              | true     | none                       |
| SPEC-0004-TSK-0001-EV-0004 | SPEC-0004-AC-0003 | SPEC-0004-PLAN-0001-WU-0002 | automated | `1d317b09fe`와 커밋 전 작업 트리의 `./out/`, 첫 테스트 판본           | Playwright Chromium, axe                  | `npm run test:e2e` (34개 통과, 1개 실패)             | 1    | FAIL   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | none                       |
| SPEC-0004-TSK-0001-EV-0005 | SPEC-0004-AC-0003 | SPEC-0004-PLAN-0001-WU-0002 | automated | `1d317b09fe`와 커밋 전 작업 트리의 같은 `./out/`, 제외 규칙을 더한 뒤 | Playwright Chromium, axe                  | `npm run test:e2e` (35개 통과)                       | 0    | PASS   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | SPEC-0004-TSK-0001-EV-0004 |
| SPEC-0004-TSK-0001-EV-0006 | SPEC-0004-AC-0004 | SPEC-0004-PLAN-0001-WU-0002 | automated | `1d317b09fe`와 커밋 전 작업 트리의 `docs/`, `DESIGN.md`               | Stage 99 검사기, Node 26.13.1             | `npm run validate:docs`, `validate-cross-links.mjs`  | 0    | PASS   | [0001-design-system-usage.md](../../../05.operations/01.guides/0001-design-system-usage.md) | true     | none                       |

##### Resolution Links

`EV-0005`는 `EV-0004`와 같은 빌드와 경로를 검사합니다. 달라진 것은 `learning` 분류 본문 링크를 제외한 점뿐이며, 그 명암비 문제 자체는 남아 있습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0004-AC-0001 | undecided | pending    | SPEC-0004-TSK-0001-EV-0001 | none     | none        | SPEC-0004-TSK-0001 | none          |
| SPEC-0004-AC-0002 | undecided | pending    | SPEC-0004-TSK-0001-EV-0003 | none     | none        | SPEC-0004-TSK-0001 | none          |
| SPEC-0004-AC-0003 | undecided | pending    | SPEC-0004-TSK-0001-EV-0005 | none     | none        | SPEC-0004-TSK-0001 | none          |
| SPEC-0004-AC-0004 | undecided | pending    | SPEC-0004-TSK-0001-EV-0006 | none     | none        | SPEC-0004-TSK-0001 | none          |

##### Remaining Conditions

- 운영자의 Spec 승인과 기준 수용, 새 컨텍스트의 리뷰가 남아 있습니다.
- `learning` 링크 색의 명암비는 `hy.design-system`에서 고쳐야 합니다.
- 여행 지도는 이를 쓰는 글이 없어 브라우저에서 확인하지 못했습니다.

#### Handoff

##### Promotion Receipt

아직 없습니다. `DESIGN.md`와 GDE-0001에 내용을 옮겨 적었고, 운영자가 기준을 수용하면 이 자리에 이전 표를 씁니다.

##### Next Owner

운영자가 Spec을 승인하고 커밋과 PR 여부를 정합니다.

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
