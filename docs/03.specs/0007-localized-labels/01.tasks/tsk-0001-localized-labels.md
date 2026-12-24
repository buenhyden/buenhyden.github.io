---
title: "화면 언어에 맞는 라벨 실행"
version: "0.4.0"
type: "sdlc/task"
status: "ready"
owner: "frontend-implementer"
updated: "2026-12-24"
artifact_id: "SPEC-0007-TSK-0001"
parent_ids: ["SPEC-0007-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-24: 요청사항에서 남아 있는 작업이 있는지 검토해서 이어서 계속 진행한다"
---

# 화면 언어에 맞는 라벨 실행

## 문서 개요

### 목적과 독자

SPEC-0007의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

두 작업 단위의 유일한 실행 기록입니다. 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `0d04cb1322` (`dev`)
- 근거: 운영자의 2026-12-24 요청 "요청사항에서 남아 있는 작업이 있는지 검토해서 이어서 계속 진행한다". 운영자는 이어서 "SPEC-0007의 Spec과 Plan을 승인한 것으로 기록하고, feature/localized-labels 브랜치에서 위 세 가지를 구현해 전체 검증을 한 뒤 로컬 커밋"하라고 지시했습니다. 이어서 push와 `dev` 대상 PR #178, 리뷰를 지시했고, "PR #178의 지적을 feature/localized-labels 브랜치에서 고쳐 전체 검증을 한 뒤 커밋·push하고, 추가된 diff를 읽기 전용 에이전트로 다시 리뷰해 PR #178 본문을 갱신"하라고 지시했습니다. 병합은 아직 승인받지 않았습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0007-PLAN-0001-WU-0001`과 `SPEC-0007-PLAN-0001-WU-0002`를 수행해 SPEC-0007의 기준 세 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 구현 전에 소스와 이전에 만든 `out/`에서 한국어 화면의 영어 라벨과 붙은 읽기 시간, 중복 함수를 확인했습니다.
- `WU-0001`: 브라우저 테스트를 먼저 더해 고치기 전 빌드에서 실패를 확인했습니다. 라벨 열한 개를 두 언어의 사전에 넣고 컴포넌트가 쓰게 했습니다. 읽기 시간은 영어 단위가 앞의 공백을 갖게 해 카드와 글 화면을 맞췄습니다. `toVariant()`는 `src/lib/image-variant.ts` 한 곳에 모았습니다. 광고 자리의 라벨은 필수 prop이라 단위 테스트 두 파일에도 값을 넣었습니다.
- `WU-0002`: GDE-0001에 번역한 라벨을 넘기는 규칙을 더했습니다.
- 리뷰: 읽기 전용 에이전트가 PR #178의 `825084abd4`를 보고 `approve with notes` 의견을 냈습니다. 지적에 따라 테스트를 먼저 보강해 실패를 확인하고, 검색 지우기 버튼, 태그 펼치기, 시리즈 편수, 기술 스택, 이메일의 영어를 사전으로 옮겼습니다. 홈 그림의 이름은 실제 그림에 맞게 산 능선으로, 광고 자리의 이름은 광고가 나올 때도 맞게 고쳤습니다.
- 재리뷰: 같은 에이전트가 `aa3ad7ccc5`에서 추가된 diff를 보고 `request changes` 의견을 냈습니다. 막는 지적은 Spec의 넓어진 범위가 승인되지 않은 것이고, 나머지는 LOW입니다. 보이는 라벨은 해당 화면에서만 검사하고, 영문 제목의 예외는 그림의 `alt`로 좁히고, 이메일 테스트는 화면이 준비된 뒤 누르게 했습니다.

##### Blockers and Decisions

- 테스트: 한국어 홈, 아카이브, 프로젝트 목록과 상세, 글 화면에서 한글이 없는 이름을 모두 실패로 봅니다. 정해진 문구만 찾으면 패키지가 새 영어 기본값을 더할 때 놓치기 때문입니다. 예외는 화면의 제목과 같은 그림의 `alt`, 그리고 홈의 `Portal carousel`입니다. 뒤의 것은 `buenhyden/hy.design-system#108`에서 고칩니다.
- 부하: 통합 테스트를 계약 테스트와 함께 돌렸을 때 하나가 20초 시간 초과로 실패했습니다. 단독으로 다시 돌려 23개가 모두 통과했습니다.
- 증거의 한계: `EV-0002`를 만든 테스트는 밤 그림, 검색어를 넣은 상태, 광고 대기 문구를 보지 않아 `AC-0001`을 모두 증명하지 못했습니다. 보강한 테스트의 `EV-0007`과 `EV-0008`이 대신합니다.
- 범위: 한국어 페이지 전체의 영어 문구와 패키지 기본 라벨을 스크립트로 훑었습니다. 남은 영어는 원고의 값, 고유 명사, 두 언어에 같이 쓰는 머리말, `Portal carousel`, 하단의 `Sitemap` 링크, 댓글 위젯이 스스로 붙이는 `Comments` 제목입니다. 뒤의 둘은 이번에 바꾸지 않았습니다.
- 승인: Spec 1.0.1은 `AC-0001`이 가리키는 목록에 `Clear search`, `Show all`, `Show less`, `N parts`, `Stack`, `Email`을 더했습니다. `AC-0001`의 문장은 그대로지만 범위가 넓어졌으므로 새 승인이 필요합니다. 문서 생애주기 정책은 이때 Spec을 `in-review`로 돌리게 하지만, 그러면 Task가 `ready`일 수 없고 Task에는 `ready`에서 되돌아가는 전이가 없습니다. 그래서 상태는 그대로 두고, 승인이 필요하다는 사실을 여기와 Spec의 `adoption`에 적습니다. 승인 전에는 PR #178을 병합하지 않습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                | Work Unit                   | Method    | Input                                               | Tool and Config                   | Command                                                                                                                            | Exit | Result | Location                                                                                    | Required | Resolves                   |
| -------------------------- | ------------------------------------------------------- | --------------------------- | --------- | --------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ------------------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0007-TSK-0001-EV-0001 | SPEC-0007-AC-0001, SPEC-0007-AC-0002                    | SPEC-0007-PLAN-0001-WU-0001 | automated | `0d04cb1322`의 이전 빌드와 새 테스트                | Playwright, Chromium              | `npx playwright test -g "in Korean\|reading time\|English archive"` (6개 중 5개 실패)                                              | 1    | FAIL   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | none                       |
| SPEC-0007-TSK-0001-EV-0002 | SPEC-0007-AC-0001, SPEC-0007-AC-0002, SPEC-0007-AC-0003 | SPEC-0007-PLAN-0001-WU-0001 | automated | `0d04cb1322`와 커밋 전 작업 트리의 빌드             | Playwright, Chromium              | `npm run test:e2e` (45개 통과)                                                                                                     | 0    | PASS   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | SPEC-0007-TSK-0001-EV-0001 |
| SPEC-0007-TSK-0001-EV-0003 | SPEC-0007-AC-0003                                       | SPEC-0007-PLAN-0001-WU-0001 | automated | `0d04cb1322`와 커밋 전 작업 트리                    | ESLint, hy-ds-guard, tsc, Vitest  | `npm run lint`, `npm run typecheck`, `npm run test:unit` (73개), `npm run test:integration` (23개), `npm run test:contracts` (3개) | 0    | PASS   | [image-variant.ts](../../../../src/lib/image-variant.ts)                                    | true     | none                       |
| SPEC-0007-TSK-0001-EV-0004 | SPEC-0007-AC-0003                                       | SPEC-0007-PLAN-0001-WU-0001 | automated | `0d04cb1322`와 커밋 전 작업 트리                    | Next.js, 내보내기 검사            | `npm run build`, `npm run verify:export`                                                                                           | 0    | PASS   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)              | true     | none                       |
| SPEC-0007-TSK-0001-EV-0005 | SPEC-0007-AC-0001                                       | SPEC-0007-PLAN-0001-WU-0002 | automated | `0d04cb1322`와 커밋 전 작업 트리의 `docs/`          | Stage 99 검사기                   | `npm run validate:docs`, `validate-cross-links.mjs`                                                                                | 0    | PASS   | [0001-design-system-usage.md](../../../05.operations/01.guides/0001-design-system-usage.md) | true     | none                       |
| SPEC-0007-TSK-0001-EV-0006 | SPEC-0007-AC-0001                                       | SPEC-0007-PLAN-0001-WU-0001 | automated | `825084abd4`의 빌드와 보강한 테스트                 | Playwright, Chromium              | `npx playwright test -g "Korean names\|reading time\|English labels\|revealed email"` (13개 중 5개 실패)                           | 1    | FAIL   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | none                       |
| SPEC-0007-TSK-0001-EV-0007 | SPEC-0007-AC-0001, SPEC-0007-AC-0002, SPEC-0007-AC-0003 | SPEC-0007-PLAN-0001-WU-0001 | automated | `825084abd4`와 리뷰 지적을 고친 작업 트리의 빌드    | Playwright, Chromium              | `npm run test:e2e` (53개 통과)                                                                                                     | 0    | PASS   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | SPEC-0007-TSK-0001-EV-0006 |
| SPEC-0007-TSK-0001-EV-0008 | SPEC-0007-AC-0001, SPEC-0007-AC-0003                    | SPEC-0007-PLAN-0001-WU-0001 | automated | `825084abd4`와 리뷰 지적을 고친 작업 트리           | ESLint, hy-ds-guard, tsc, Vitest  | `npm run lint`, `npm run typecheck`, `npm run test:unit` (74개), `npm run test:integration` (23개), `npm run test:contracts` (3개) | 0    | PASS   | [ad-consent.unit.test.tsx](../../../../tests/unit/ad-consent.unit.test.tsx)                 | true     | none                       |
| SPEC-0007-TSK-0001-EV-0009 | SPEC-0007-AC-0003                                       | SPEC-0007-PLAN-0001-WU-0001 | automated | `825084abd4`와 리뷰 지적을 고친 작업 트리           | Next.js, 내보내기 검사            | `npm run build`, `npm run verify:export`                                                                                           | 0    | PASS   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)              | true     | none                       |
| SPEC-0007-TSK-0001-EV-0010 | SPEC-0007-AC-0001                                       | SPEC-0007-PLAN-0001-WU-0002 | automated | `825084abd4`와 리뷰 지적을 고친 작업 트리의 `docs/` | Stage 99 검사기                   | `npm run validate:docs`, `validate-cross-links.mjs`                                                                                | 0    | PASS   | [0001-design-system-usage.md](../../../05.operations/01.guides/0001-design-system-usage.md) | true     | none                       |
| SPEC-0007-TSK-0001-EV-0011 | SPEC-0007-AC-0001, SPEC-0007-AC-0002, SPEC-0007-AC-0003 | SPEC-0007-PLAN-0001-WU-0001 | automated | `aa3ad7ccc5`와 재리뷰 지적을 고친 작업 트리         | Playwright, Chromium, ESLint, tsc | `npm run test:e2e` (53개 통과), `npm run lint`, `npm run typecheck`                                                                | 0    | PASS   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)            | true     | none                       |

##### Resolution Links

`EV-0002`는 `EV-0001`과 같은 테스트를 포함한 전체 브라우저 테스트를 고친 빌드에서 실행한 결과입니다. `EV-0007`은 리뷰 뒤 보강한 테스트의 실패(`EV-0006`)를 고쳐 해결한 결과입니다. `EV-0006`의 13개는 영어 밤 화면 테스트를 더하기 전의 수입니다. `EV-0011`은 재리뷰 뒤 좁힌 테스트의 결과이며, `src/`가 그대로라 `EV-0009`의 빌드를 썼습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                                                                           | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | ---------------------------------------------------------------------------------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0007-AC-0001 | undecided | pending    | SPEC-0007-TSK-0001-EV-0008, SPEC-0007-TSK-0001-EV-0010, SPEC-0007-TSK-0001-EV-0011 | none     | none        | SPEC-0007-TSK-0001 | none          |
| SPEC-0007-AC-0002 | undecided | pending    | SPEC-0007-TSK-0001-EV-0007                                                         | none     | none        | SPEC-0007-TSK-0001 | none          |
| SPEC-0007-AC-0003 | undecided | pending    | SPEC-0007-TSK-0001-EV-0007, SPEC-0007-TSK-0001-EV-0008, SPEC-0007-TSK-0001-EV-0009 | none     | none        | SPEC-0007-TSK-0001 | none          |

##### Remaining Conditions

- Spec 1.0.1이 넓힌 범위를 운영자가 승인해야 합니다.
- 기준 세 개가 운영자의 수용을 기다립니다. `AC-0001`의 `Show all`과 `Show less`는 태그가 적어 화면에 나오지 않으므로 테스트 증거가 없고 코드로만 확인했습니다.

#### Handoff

##### Promotion Receipt

아직 없습니다. 운영자가 기준을 수용하면 이 자리에 이전 표를 씁니다.

##### Next Owner

운영자가 Spec 1.0.1이 넓힌 범위의 승인, 기준 세 개의 수용과 PR #178의 병합을 정합니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0007-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0007](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
