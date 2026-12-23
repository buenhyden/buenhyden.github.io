---
title: "글 페이지의 정적 HTML 실행"
version: "1.0.0"
type: "sdlc/task"
status: "completed"
owner: "frontend-implementer"
updated: "2026-12-24"
artifact_id: "SPEC-0005-TSK-0001"
parent_ids: ["SPEC-0005-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-24: 글 페이지의 제목과 본문이 정적 HTML에 들어가도록 고치고, 이를 확인하는 검사를 추가"
---

# 글 페이지의 정적 HTML 실행

## 문서 개요

### 목적과 독자

SPEC-0005의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

두 작업 단위의 유일한 실행 기록입니다. 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `86f2bf03a7` (`dev`)
- 근거: 운영자의 2026-12-24 요청 "글 페이지의 제목과 본문이 정적 HTML에 들어가도록 고치고, 이를 확인하는 검사를 추가해 로컬에서 검증". 운영자는 이어서 Spec과 Plan의 승인 기록, GDE-0002 수정, 로컬 커밋을 지시했습니다. 같은 날 push와 `dev`로 여는 PR, 읽기 전용 리뷰, 리뷰 지적의 수정과 push도 지시했습니다. PR #170의 리뷰가 끝난 뒤 운영자는 "Spec 1.0.1 문구를 확인하고 SPEC-0005의 기준 AC-0001~AC-0004를 수용한 것으로 문서에 기록"하고, CI가 통과하면 `dev`에 병합하라고 지시했습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0005-PLAN-0001-WU-0001`과 `SPEC-0005-PLAN-0001-WU-0002`를 수행해 SPEC-0005의 기준 네 개를 확인합니다.

#### Execution Log

##### Work Performed

- `WU-0001`: `verify-static-export.mjs`에 글의 제목과 본문 검사를 넣고, 통합 테스트 1개와 브라우저 테스트 2개를 추가했습니다. 고치기 전 빌드에서 글 8개가 모두 실패하는 것을 확인했습니다. 그다음 `EntryReaderView`에서 `?from=` 값을 읽는 부분만 `ReadFromParam`으로 떼어 `<Suspense>` 안에 두고, 글 페이지 전체를 감싸던 `<Suspense>`를 없앴습니다.
- `WU-0002`: GDE-0002에 `useSearchParams()`를 쓰는 방법, 검사가 실패할 때의 증상과 조치, 확인 기준을 적었습니다.

##### Blockers and Decisions

- 절차: SDLC는 승인된 계약 뒤에 구현하도록 정하지만, 운영자의 로컬 수정 지시에 따라 `WU-0001`을 Spec보다 먼저 했습니다. 운영자가 2026-12-24에 "SPEC-0005의 Spec과 Plan을 승인한 것으로 기록"하라고 지시해 두 문서를 `approved`로 옮겼습니다. 이 승인은 `WU-0001` 구현 뒤, 커밋 전에 받은 것입니다.
- 리뷰: PR #170의 커밋 `048451bb3e`를 읽기 전용 에이전트 네 분야가 리뷰했습니다. 네 리뷰 모두 본문만 빈 글이 검사를 통과한다고 지적했습니다. 검사가 본문 영역 뒤의 푸터 글자까지 본문으로 셌고, 테스트용 페이지에는 푸터가 없어 드러나지 않았습니다. 따라서 `EV-0003`은 AC-0002를 증명하지 못했습니다. 테스트용 페이지에 푸터를 넣어 실패를 확인한 뒤(`EV-0007`) 검사를 본문 영역 안으로 한정했습니다(`EV-0008`, `EV-0009`).
- Spec 문구: 리뷰 지적에 따라 Spec 1.0.1에서 검사가 본문 영역의 글자만 확인하고 원고와 비교하지 않는다고 밝혔습니다. 수용 기준은 바꾸지 않았습니다. 운영자가 2026-12-24에 "Spec 1.0.1 문구를 확인"한 것으로 기록하라고 지시했습니다.
- 재리뷰: 네 분야가 커밋 `22d48188c9`를 다시 보고 승인했습니다. 글자 없이 사진만 있는 글과 이미지 설명에 태그 이름을 쓴 글이 검사에서 실패할 수 있다는 점은 그대로 두고 GDE-0002에 적었습니다. 지금은 해당하는 글이 없습니다.
- 다른 화면: `archive`, `projects`, `experiences` 페이지도 `<Suspense>`를 쓰지만 `useSearchParams()`를 부르지 않아 정적 HTML에 제목이 있습니다. 바꾸지 않았습니다.
- 참고 측정: 글 하나(`mcp-architecture-host-client-server`)의 화면 밀림(CLS)을 3번씩 쟀습니다. 고치기 전(운영 사이트)은 375px에서 0.30~0.38, 1440px에서 0.30~0.41이었고, 고친 뒤(로컬 빌드)는 0.06~0.10과 0.11~0.15입니다. 측정 환경이 달라 기준으로 삼지 않습니다. 한국어 글 4개의 HTML은 gzip 기준 25~29KB에서 30~37KB로 커졌습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                | Work Unit                   | Method    | Input                                                             | Tool and Config                                                              | Command                                                                                                                                                                                   | Exit | Result | Location                                                                                                                            | Required | Resolves                   |
| -------------------------- | ------------------------------------------------------- | --------------------------- | --------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0005-TSK-0001-EV-0001 | SPEC-0005-AC-0001                                       | SPEC-0005-PLAN-0001-WU-0001 | automated | `86f2bf03a7`와 새 검사만 더한 작업 트리, 고치기 전 `./out/`       | Node 26.13.1                                                                 | `npm run verify:export` (글 8개에서 오류 16건)                                                                                                                                            | 1    | FAIL   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)                                                      | true     | none                       |
| SPEC-0005-TSK-0001-EV-0002 | SPEC-0005-AC-0001                                       | SPEC-0005-PLAN-0001-WU-0001 | automated | `86f2bf03a7`와 커밋 전 작업 트리                                  | Next.js 16.5.1 webpack, Node 26.13.1                                         | `npm run build`, `npm run verify:export` (HTML 94개, 링크 4,706개)                                                                                                                        | 0    | PASS   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)                                                      | true     | SPEC-0005-TSK-0001-EV-0001 |
| SPEC-0005-TSK-0001-EV-0003 | SPEC-0005-AC-0002                                       | SPEC-0005-PLAN-0001-WU-0001 | automated | `86f2bf03a7`와 커밋 전 작업 트리                                  | Vitest 5.1.2                                                                 | `npm run test:integration` (23개 통과)                                                                                                                                                    | 0    | PASS   | [scripts-cli.integration.test.ts](../../../../tests/integration/scripts-cli.integration.test.ts)                                    | true     | none                       |
| SPEC-0005-TSK-0001-EV-0004 | SPEC-0005-AC-0001, SPEC-0005-AC-0003                    | SPEC-0005-PLAN-0001-WU-0001 | automated | `86f2bf03a7`와 커밋 전 작업 트리의 `./out/`                       | Playwright Chromium, axe                                                     | `npm run test:e2e` (39개 통과)                                                                                                                                                            | 0    | PASS   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)                                                    | true     | none                       |
| SPEC-0005-TSK-0001-EV-0005 | SPEC-0005-AC-0003                                       | SPEC-0005-PLAN-0001-WU-0001 | automated | `86f2bf03a7`와 커밋 전 작업 트리                                  | ESLint, hy-ds-guard, TypeScript 6.0.3, Vitest 5.1.2                          | `npm run lint`, `npm run typecheck`, `npm run test:unit` (73개), `npm run test:contracts` (3개)                                                                                           | 0    | PASS   | [EntryReaderView.tsx](../../../../src/components/EntryReaderView.tsx)                                                               | true     | none                       |
| SPEC-0005-TSK-0001-EV-0006 | SPEC-0005-AC-0004                                       | SPEC-0005-PLAN-0001-WU-0002 | automated | `86f2bf03a7`와 커밋 전 작업 트리의 `docs/`                        | Stage 99 검사기, Node 26.13.1                                                | `npm run validate:docs`, `validate-cross-links.mjs`                                                                                                                                       | 0    | PASS   | [0002-web-implementation-and-content-pipeline.md](../../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) | true     | none                       |
| SPEC-0005-TSK-0001-EV-0007 | SPEC-0005-AC-0002                                       | SPEC-0005-PLAN-0001-WU-0001 | automated | `048451bb3e`의 검사와 푸터를 넣은 테스트                          | Vitest 5.1.2                                                                 | `vitest run tests/integration/scripts-cli.integration.test.ts` (빈 본문을 놓침)                                                                                                           | 1    | FAIL   | [scripts-cli.integration.test.ts](../../../../tests/integration/scripts-cli.integration.test.ts)                                    | true     | none                       |
| SPEC-0005-TSK-0001-EV-0008 | SPEC-0005-AC-0002                                       | SPEC-0005-PLAN-0001-WU-0001 | automated | `048451bb3e`와 리뷰 지적을 고친 커밋 전 작업 트리                 | Vitest 5.1.2                                                                 | `npm run test:integration` (23개 통과)                                                                                                                                                    | 0    | PASS   | [scripts-cli.integration.test.ts](../../../../tests/integration/scripts-cli.integration.test.ts)                                    | true     | SPEC-0005-TSK-0001-EV-0007 |
| SPEC-0005-TSK-0001-EV-0009 | SPEC-0005-AC-0002                                       | SPEC-0005-PLAN-0001-WU-0001 | automated | `048451bb3e`의 화면 빌드에서 글 8개의 본문만 비운 사본, 고친 검사 | Node 26.13.1                                                                 | `verify-static-export.mjs --out-dir <사본>`이 글 8개를 모두 본문 누락으로 보고함                                                                                                          | 1    | PASS   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)                                                      | true     | none                       |
| SPEC-0005-TSK-0001-EV-0010 | SPEC-0005-AC-0001, SPEC-0005-AC-0003                    | SPEC-0005-PLAN-0001-WU-0001 | automated | `048451bb3e`와 리뷰 지적을 고친 커밋 전 작업 트리                 | Next.js 16.5.1 webpack, Playwright Chromium, axe                             | `npm run build`, `npm run verify:export` (HTML 94개, 링크 4,706개), `npm run test:e2e` (39개 통과)                                                                                        | 0    | PASS   | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)                                                    | true     | none                       |
| SPEC-0005-TSK-0001-EV-0011 | SPEC-0005-AC-0003                                       | SPEC-0005-PLAN-0001-WU-0001 | automated | `048451bb3e`와 리뷰 지적을 고친 커밋 전 작업 트리                 | ESLint, hy-ds-guard, TypeScript 6.0.3, Vitest 5.1.2                          | `npm run lint`, `npm run typecheck`, `npm run test:unit` (73개), `npm run test:contracts` (3개), `npm run test:workflows`, `npm run validate:public-copy`                                 | 0    | PASS   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)                                                      | true     | none                       |
| SPEC-0005-TSK-0001-EV-0012 | SPEC-0005-AC-0004                                       | SPEC-0005-PLAN-0001-WU-0002 | automated | `048451bb3e`와 리뷰 지적을 고친 커밋 전 작업 트리의 `docs/`       | Stage 99 검사기, Node 26.13.1                                                | `npm run validate:docs`, `validate-cross-links.mjs`                                                                                                                                       | 0    | PASS   | [0002-web-implementation-and-content-pipeline.md](../../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) | true     | none                       |
| SPEC-0005-TSK-0001-EV-0013 | SPEC-0005-AC-0001, SPEC-0005-AC-0002, SPEC-0005-AC-0003 | SPEC-0005-PLAN-0001-WU-0001 | automated | 커밋 `22d48188c9`                                                 | Next.js 16.5.1 webpack, Vitest 5.1.2, Playwright Chromium, axe, Node 26.13.1 | `npm run lint`, `typecheck`, `test:unit` (73개), `test:integration` (23개), `test:contracts` (3개), `test:workflows`, `validate:public-copy`, `build`, `verify:export`, `test:e2e` (39개) | 0    | PASS   | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)                                                      | true     | none                       |
| SPEC-0005-TSK-0001-EV-0014 | SPEC-0005-AC-0004                                       | SPEC-0005-PLAN-0001-WU-0002 | automated | 커밋 `22d48188c9`의 `docs/`                                       | Stage 99 검사기, Node 26.13.1                                                | `npm run validate:docs`                                                                                                                                                                   | 0    | PASS   | [0002-web-implementation-and-content-pipeline.md](../../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) | true     | none                       |

##### Resolution Links

`EV-0002`는 `EV-0001`과 같은 검사를 고친 뒤의 빌드에 실행한 결과입니다. `EV-0008`은 `EV-0007`과 같은 테스트를 고친 검사로 실행한 결과입니다. `EV-0009`의 종료 코드 `1`은 검사가 빈 본문을 거부했다는 뜻이므로 기대한 결과입니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent | Acceptance | Evidence                                                                                                                                   | Decision                                           | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0005-AC-0001 | accept | accepted   | SPEC-0005-TSK-0001-EV-0002, SPEC-0005-TSK-0001-EV-0004, SPEC-0005-TSK-0001-EV-0010, SPEC-0005-TSK-0001-EV-0013                             | operator 2026-12-24: "기준 AC-0001~AC-0004를 수용" | operator    | SPEC-0005-TSK-0001 | none          |
| SPEC-0005-AC-0002 | accept | accepted   | SPEC-0005-TSK-0001-EV-0008, SPEC-0005-TSK-0001-EV-0009, SPEC-0005-TSK-0001-EV-0013                                                         | operator 2026-12-24: "기준 AC-0001~AC-0004를 수용" | operator    | SPEC-0005-TSK-0001 | none          |
| SPEC-0005-AC-0003 | accept | accepted   | SPEC-0005-TSK-0001-EV-0004, SPEC-0005-TSK-0001-EV-0005, SPEC-0005-TSK-0001-EV-0010, SPEC-0005-TSK-0001-EV-0011, SPEC-0005-TSK-0001-EV-0013 | operator 2026-12-24: "기준 AC-0001~AC-0004를 수용" | operator    | SPEC-0005-TSK-0001 | none          |
| SPEC-0005-AC-0004 | accept | accepted   | SPEC-0005-TSK-0001-EV-0006, SPEC-0005-TSK-0001-EV-0012, SPEC-0005-TSK-0001-EV-0014                                                         | operator 2026-12-24: "기준 AC-0001~AC-0004를 수용" | operator    | SPEC-0005-TSK-0001 | none          |

##### Remaining Conditions

운영자가 2026-12-24에 SPEC-0005-AC-0001부터 SPEC-0005-AC-0004까지 수용했습니다. 이 행은 PR #170이 병합될 때 효력이 생깁니다. 기준 밖에 남은 일은 다음과 같습니다.

- 글자 없이 사진만 있는 글과 이미지 설명에 태그 이름을 쓴 글은 검사에서 실패할 수 있습니다. 조치는 GDE-0002에 있습니다.
- 1440px의 화면 밀림은 0.11~0.15로 0.1을 조금 넘습니다. Spec의 범위 밖입니다.

#### Handoff

##### Promotion Receipt

| Meaning                                                         | Owner                                                                                        | Disposition | Target     | Consumer Update                                              | Verification            | Accepted By | Residual |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----------- | ---------- | ------------------------------------------------------------ | ----------------------- | ----------- | -------- |
| 글은 정적 HTML만으로 읽을 수 있어야 하고 내보내기 검사가 지킨다 | [GDE-0002](../../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) | promoted    | `GDE-0002` | `src/`, `scripts/audit/verify-static-export.mjs`, `RUN-0003` | `npm run validate:docs` | operator    | none     |

##### Next Owner

없습니다. 패키지는 퇴역을 기다립니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0005-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0005](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다. 증거는 로컬 명령의 결과입니다.
