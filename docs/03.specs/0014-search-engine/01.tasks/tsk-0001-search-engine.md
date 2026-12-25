---
title: "사이트 검색의 교체 실행"
version: "0.2.0"
type: "sdlc/task"
status: "in-progress"
owner: "frontend-implementer"
updated: "2026-12-26"
artifact_id: "SPEC-0014-TSK-0001"
parent_ids: ["SPEC-0014-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "blog"
  layer: "product"
adoption: "Approved by the operator on 2026-12-26: Spec과 Plan(SPEC-0014)을 승인된 것으로 기록"
---

# 사이트 검색의 교체 실행

## 문서 개요

### 목적과 독자

SPEC-0014의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위 하나의 유일한 실행 기록입니다. `main` 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `fd80bd3a22` (`dev`)
- 승인: 운영자의 2026-12-26 지시 "검색 교체의 Spec과 Plan(SPEC-0014)을 승인된 것으로 기록한 뒤, 검색 교체를 로컬 브랜치에서 구현". 푸시와 PR은 포함하지 않습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 작업 단위를 수행해 SPEC-0014의 기준 여섯 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 지금 검색 코드와 디자인 시스템 3.7.0의 엔진을 읽고, 지금 글로 두 검색의 결과와 색인의 크기를 비교해 초안을 썼습니다. 구현은 하지 않았습니다. 비교에 쓴 스크립트는 저장소에 넣지 않았습니다.
- 구현: 색인이 낱말 목록 대신 본문을 글자 그대로 담게 하고, 검색 창을 디자인 시스템의 엔진에 이었습니다. 두 벌이던 검색 함수와 조사 목록을 없앴습니다. 검색어 32개의 테스트는 구현 전에 실패하는 것을 먼저 확인했습니다. 그 테스트는 2026-12-26까지의 글로만 재므로 새 글이 정답을 바꾸지 않습니다.
- 동의어는 쿠버네티스와 도커를 포함한 기술 이름 열한 묶음입니다. 모든 낱말이 두 언어에서 결과를 냅니다.
- 브라우저가 옛 색인을 계속 쓰지 않도록 색인을 받을 때마다 서버에 새 파일이 있는지 묻습니다.
- 색인의 크기는 한국어 93KB(gzip 27KB), 영어 88KB(gzip 25KB)입니다. Spec의 80KB와 76KB는 들여쓰기 없이 잰 값입니다. 첫 비슷한 검색은 낱말표를 만드는 시간이 더 듭니다. Node에서 두 언어의 색인을 열고 검색어 13개를 찾는 데 모두 82ms가 걸렸습니다. 브라우저에서는 따로 재지 않았습니다.
- 검색 창을 네 상태(결과, 비슷한 결과, 없음, 오류), 두 언어, 390px과 1440px, 낮과 밤으로 32개 찍었고, 모두 가로 넘침과 axe 지적이 없었습니다.

##### Blockers and Decisions

- Spec과 Plan이 승인되어 구현을 시작합니다.
- 저장소에 든 색인 두 파일(`public/search-index.{ko,en}.json`)은 Spec의 대상이라 새 모양으로 다시 만들어 함께 커밋했습니다. Plan의 쓰기 범위에는 적혀 있지 않습니다. 옛 모양을 두면 새로 받은 저장소의 개발 서버에서 검색이 오류로 나옵니다. 함께 다시 만들어진 피드와 사이트맵은 커밋하지 않았습니다.
- 엔진의 기본 가중치에서는 조사가 붙은 두 낱말로 찾을 때 제목보다 태그 두 개가 앞섭니다. 가중치는 이 저장소에서 정하지 않으므로 그대로 두었습니다.
- `.agents/skills/api-doc-standards/SKILL.md`의 색인 설명에 없어진 `weights`가 남아 있습니다. 이 작업의 쓰기 범위 밖이라 고치지 않았습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                                   | Work Unit                   | Method    | Input                                                    | Tool and Config      | Command                                                                                                                                                                                                                                                                                 | Exit | Result  | Location                                                                                 | Required | Resolves                   |
| -------------------------- | -------------------------------------------------------------------------- | --------------------------- | --------- | -------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------- | ---------------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0014-TSK-0001-EV-0001 | SPEC-0014-AC-0001, SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0005 | SPEC-0014-PLAN-0001-WU-0001 | automated | 실제 글로 만든 색인                                      | Vitest               | `npm run test:unit`                                                                                                                                                                                                                                                                     | none | NOT_RUN | none                                                                                     | true     | none                       |
| SPEC-0014-TSK-0001-EV-0002 | SPEC-0014-AC-0002, SPEC-0014-AC-0004, SPEC-0014-AC-0006                    | SPEC-0014-PLAN-0001-WU-0001 | automated | 빌드한 `out/`                                            | Playwright, Chromium | `npm run test:e2e`                                                                                                                                                                                                                                                                      | none | NOT_RUN | none                                                                                     | true     | none                       |
| SPEC-0014-TSK-0001-EV-0003 | SPEC-0014-AC-0001, SPEC-0014-AC-0002, SPEC-0014-AC-0004                    | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `0a78e25c0f`, 실제 글로 만든 색인                   | Vitest               | `npm run test:contracts` (49개 통과)                                                                                                                                                                                                                                                    | 0    | PASS    | [site-search.contract.test.ts](../../../../tests/contracts/site-search.contract.test.ts) | true     | none                       |
| SPEC-0014-TSK-0001-EV-0004 | SPEC-0014-AC-0003                                                          | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `0ae9f9f6da` 위의 커밋 전 작업 트리를 빌드한 `out/` | Playwright, Chromium | `npm run test:e2e` (102개 통과, 1개 실패)                                                                                                                                                                                                                                               | 1    | FAIL    | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)         | true     | none                       |
| SPEC-0014-TSK-0001-EV-0005 | SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0006 | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `0a78e25c0f`의 소스를 빌드한 `out/`                 | Playwright, Chromium | `npm run test:e2e` (103개 통과)                                                                                                                                                                                                                                                         | 0    | PASS    | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)         | true     | SPEC-0014-TSK-0001-EV-0004 |
| SPEC-0014-TSK-0001-EV-0006 | SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0005 | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `0a78e25c0f`, 시험 데이터                           | Vitest               | `npm run lint`, `npm run typecheck`, `npm run test:unit` (140개 통과), `npm run test:integration` (24개 통과), `npm run validate:config-contracts`, `npm run validate:public-copy`, `npm run generate:seo-search`, `npm run build:ci`, `npm run verify:export`, `npm run validate:docs` | 0    | PASS    | [content-loader.unit.test.ts](../../../../tests/unit/content-loader.unit.test.ts)        | true     | none                       |

##### Resolution Links

- `SPEC-0014-TSK-0001-EV-0004`의 실패는 시험 검색어 때문이었습니다. `promethues`로 찾은 문서는 제목과 요약에 `prometheus`가 없어 강조할 자리가 없었습니다. 검색어를 `docekr`로 바꿨고 제품 코드는 고치지 않았습니다. `SPEC-0014-TSK-0001-EV-0005`이 해결합니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0014-AC-0001 | undecided | pending    | SPEC-0014-TSK-0001-EV-0003 | none     | none        | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0002 | undecided | pending    | SPEC-0014-TSK-0001-EV-0005 | none     | none        | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0003 | undecided | pending    | SPEC-0014-TSK-0001-EV-0005 | none     | none        | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0004 | undecided | pending    | SPEC-0014-TSK-0001-EV-0005 | none     | none        | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0005 | undecided | pending    | SPEC-0014-TSK-0001-EV-0006 | none     | none        | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0006 | undecided | pending    | SPEC-0014-TSK-0001-EV-0005 | none     | none        | SPEC-0014-TSK-0001 | none          |

##### Remaining Conditions

- 수용 결정과 독립 리뷰가 남아 있습니다.
- 실제 방문자의 검색으로 확인한 것이 아닙니다.

#### Handoff

##### Promotion Receipt

작업 단위를 마칠 때 이 Task가 Plan의 Promotion Map을 따라 기록합니다.

##### Next Owner

`qa-reviewer` 또는 `code-reviewer`가 PR의 독립 리뷰를 맡고, 수용은 운영자가 결정합니다. 푸시와 PR은 운영자의 승인을 받은 뒤에 합니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0014-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0014](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
