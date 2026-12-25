---
title: "사이트 검색의 교체 실행"
version: "1.0.1"
type: "sdlc/task"
status: "completed"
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
- 동의어는 쿠버네티스와 도커를 포함한 기술 이름 열한 묶음입니다.
- 브라우저가 옛 색인을 계속 쓰지 않도록 색인을 받을 때마다 서버에 새 파일이 있는지 묻습니다.
- 색인의 크기는 한국어 93KB(gzip 27KB), 영어 88KB(gzip 25KB)입니다. Spec의 80KB와 76KB는 들여쓰기 없이 잰 값입니다. 첫 비슷한 검색은 낱말표를 만드는 시간이 더 듭니다. Node에서 두 언어의 색인을 열고 검색어 13개를 찾는 데 모두 82ms가 걸렸습니다.
- 검색 창을 네 상태(결과, 비슷한 결과, 없음, 오류), 두 언어, 390px과 1440px, 낮과 밤으로 32개 찍었고, 모두 가로 넘침과 axe 지적이 없었습니다.
- 독립 리뷰(읽기 전용 에이전트, 커밋 `f1cf760371`)는 막는 지적 없이 아홉 건을 냈습니다. 비슷한 결과의 안내가 첫 문서의 낱말만 적던 것을 모든 결과에서 모아 세 개까지 적게 했습니다. 색인의 본문에서 빠져 있던 코드를 넣고 주석은 뺐습니다. 실제 글의 테스트는 앞의 세 결과와 엉뚱한 추측만 보게 하고, 나머지는 고정한 시험 데이터로 옮겼습니다. 탭의 숫자는 보이는 결과의 수와 비교합니다.
- 고친 뒤 색인은 한국어 94KB(gzip 27KB), 영어 89KB(gzip 25KB)입니다. 32개 화면을 다시 찍었고 가로 넘침과 axe 지적이 없었습니다.
- 브라우저에서 입력부터 다음 화면까지 다섯 번씩 잰 가운데 값은 첫 비슷한 검색 57ms, 다음 비슷한 검색 48ms, 맞는 결과 35ms입니다. CPU를 네 배 느리게 하면 144ms, 151ms, 66ms입니다. 실제 휴대폰에서는 재지 않았습니다.
- PR #231을 병합한 뒤 디자인 시스템을 3.8.0으로 올렸습니다. 이 버전부터 Enter가 화면의 첫 결과를 열므로, 검색어가 있으면 가장 맞는 결과가 든 묶음과 탭을 맨 앞에 둡니다. 검색어가 없을 때의 순서는 그대로입니다.
- 배포 전 독립 리뷰(커밋 `d5624b9d46`)는 닫히지 않은 주석이나 짝이 맞지 않는 백틱이 있으면 주석이 색인에 남을 수 있다고 지적했습니다. `a16efde4ca`에서 색인의 본문을 글 화면과 같은 해석기로 읽게 했습니다. 그래서 하이픈이 든 낱말, `user_id` 같은 이름, 굵은 글자 뒤의 조사도 화면에 보이는 대로 남습니다. 낱말 19개를 두 언어에서 찾은 결과의 수는 전과 같습니다. 고친 부분은 독립 리뷰를 받지 않았습니다.
- 공개된 사이트에서 초성 `ㅌㄹㅈㅅ`과 `structuredContent`로 맞는 글을 찾는 것을 확인했습니다.
- PR #240의 독립 리뷰는 각주 표시가 낱말을 둘로 나눈다고 지적했습니다. `1777dd862a`에서 고쳤습니다. 아무 데서도 부르지 않은 각주는 화면에 나오지 않지만 색인에는 남습니다. 지금 각주를 쓴 글은 없습니다.
- 커밋 `1777dd862a`만 따로 독립 리뷰했고 막는 문제가 없었습니다. 뒤로 가기 테스트가 글자 크기가 실제로 커졌는지 먼저 확인하지 않는다는 작은 지적 한 건은 남겼습니다.

##### Blockers and Decisions

- Spec과 Plan이 승인되어 구현을 시작합니다.
- 저장소에 든 색인 두 파일(`public/search-index.{ko,en}.json`)은 Spec의 대상이라 새 모양으로 다시 만들어 함께 커밋했습니다. Plan의 쓰기 범위에는 적혀 있지 않습니다. 옛 모양을 두면 새로 받은 저장소의 개발 서버에서 검색이 오류로 나옵니다. 함께 다시 만들어진 피드와 사이트맵은 커밋하지 않았습니다.
- 엔진의 기본 가중치에서는 조사가 붙은 두 낱말로 찾을 때 제목보다 태그 두 개가 앞섭니다. 가중치는 이 저장소에서 정하지 않으므로 그대로 두었습니다.
- `.agents/skills/api-doc-standards/SKILL.md`의 색인 설명에 없어진 `weights`가 남아 있습니다. 이 작업의 쓰기 범위 밖이라 고치지 않았습니다.
- 옛 검색의 설정(`weights`, `koreanParticleStripping`, `multiTokenOperator`, `maxResults`)이 `config/site/site.config.json`과 그 스키마에 남아 있습니다. 읽는 코드는 없습니다. 승인된 쓰기 범위 밖이라 고치지 않았습니다.
- 위의 옛 설정은 운영자의 승인(2026-12-26)을 받아 커밋 `47a0c05425`에서 지웠습니다.
- 운영자는 2026-12-26에 "별도 로컬 브랜치에서 검사기의 허용 목록에 DESIGN.md와 PRODUCT.md를 더해 두 Spec을 완료로 바꾼다"고 지시했습니다. Registry의 `promotion.owner_roots`에 두 문서를 더하고 이 Task를 완료로 바꿨습니다.
- 배포 전에 열어 둔 탭은 옛 코드로 새 색인을 받으므로, 검색어를 치면 화면이 오류로 바뀔 수 있습니다. 새로고침하면 돌아옵니다. 색인의 주소를 바꾸면 막을 수 있지만 Spec이 주소를 그대로 두기로 했습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                                                      | Work Unit                   | Method    | Input                                                         | Tool and Config      | Command                                                                                                                                                                                                                                                                                 | Exit | Result  | Location                                                                                 | Required | Resolves                   |
| -------------------------- | --------------------------------------------------------------------------------------------- | --------------------------- | --------- | ------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------- | ---------------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0014-TSK-0001-EV-0001 | SPEC-0014-AC-0001, SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0005                    | SPEC-0014-PLAN-0001-WU-0001 | automated | 실제 글로 만든 색인                                           | Vitest               | `npm run test:unit`                                                                                                                                                                                                                                                                     | none | NOT_RUN | none                                                                                     | true     | none                       |
| SPEC-0014-TSK-0001-EV-0002 | SPEC-0014-AC-0002, SPEC-0014-AC-0004, SPEC-0014-AC-0006                                       | SPEC-0014-PLAN-0001-WU-0001 | automated | 빌드한 `out/`                                                 | Playwright, Chromium | `npm run test:e2e`                                                                                                                                                                                                                                                                      | none | NOT_RUN | none                                                                                     | true     | none                       |
| SPEC-0014-TSK-0001-EV-0003 | SPEC-0014-AC-0001, SPEC-0014-AC-0002, SPEC-0014-AC-0004                                       | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `0a78e25c0f`, 실제 글로 만든 색인                        | Vitest               | `npm run test:contracts` (49개 통과)                                                                                                                                                                                                                                                    | 0    | PASS    | [site-search.contract.test.ts](../../../../tests/contracts/site-search.contract.test.ts) | true     | none                       |
| SPEC-0014-TSK-0001-EV-0004 | SPEC-0014-AC-0003                                                                             | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `0ae9f9f6da` 위의 커밋 전 작업 트리를 빌드한 `out/`      | Playwright, Chromium | `npm run test:e2e` (102개 통과, 1개 실패)                                                                                                                                                                                                                                               | 1    | FAIL    | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)         | true     | none                       |
| SPEC-0014-TSK-0001-EV-0005 | SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0006                    | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `0a78e25c0f`의 소스를 빌드한 `out/`                      | Playwright, Chromium | `npm run test:e2e` (103개 통과)                                                                                                                                                                                                                                                         | 0    | PASS    | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)         | true     | SPEC-0014-TSK-0001-EV-0004 |
| SPEC-0014-TSK-0001-EV-0006 | SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0005                    | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `0a78e25c0f`, 시험 데이터                                | Vitest               | `npm run lint`, `npm run typecheck`, `npm run test:unit` (140개 통과), `npm run test:integration` (24개 통과), `npm run validate:config-contracts`, `npm run validate:public-copy`, `npm run generate:seo-search`, `npm run build:ci`, `npm run verify:export`, `npm run validate:docs` | 0    | PASS    | [content-loader.unit.test.ts](../../../../tests/unit/content-loader.unit.test.ts)        | true     | none                       |
| SPEC-0014-TSK-0001-EV-0007 | SPEC-0014-AC-0001, SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0005 | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `955e5fb653`                                             | Vitest               | `npm run lint`, `npm run typecheck`, `npm run validate:public-copy`, `npm run test:unit` (153개 통과), `npm run test:contracts` (38개 통과), `npm run test:integration` (24개 통과), `npm run build`, `npm run verify:export`                                                           | 0    | PASS    | [content-loader.unit.test.ts](../../../../tests/unit/content-loader.unit.test.ts)        | true     | none                       |
| SPEC-0014-TSK-0001-EV-0008 | SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0006                    | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `955e5fb653`의 소스를 빌드한 `out/`                      | Playwright, Chromium | `npm run test:e2e` (103개 통과)                                                                                                                                                                                                                                                         | 0    | PASS    | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)         | true     | none                       |
| SPEC-0014-TSK-0001-EV-0009 | SPEC-0014-AC-0003, SPEC-0014-AC-0006                                                          | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `47a0c05425`의 소스를 빌드한 `out/`, 디자인 시스템 3.8.0 | Playwright, Chromium | `npm run test:e2e` (104개 통과)                                                                                                                                                                                                                                                         | 0    | PASS    | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)         | true     | none                       |
| SPEC-0014-TSK-0001-EV-0010 | SPEC-0014-AC-0001, SPEC-0014-AC-0005                                                          | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `47a0c05425`, 디자인 시스템 3.8.0                        | Next.js              | `npm run build`, `npm run verify:export`                                                                                                                                                                                                                                                | 0    | PASS    | [verify-static-export.mjs](../../../../scripts/audit/verify-static-export.mjs)           | true     | none                       |
| SPEC-0014-TSK-0001-EV-0011 | SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004                                       | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `5d35abe727`, 디자인 시스템 3.8.0                        | Vitest               | `npm run lint`, `npm run typecheck`, `npm run validate:config-contracts`, `npm run validate:public-copy`, `npm run test:unit` (154개 통과), `npm run test:contracts` (38개 통과), `npm run test:integration` (24개 통과)                                                                | 0    | PASS    | [content-loader.unit.test.ts](../../../../tests/unit/content-loader.unit.test.ts)        | true     | none                       |
| SPEC-0014-TSK-0001-EV-0012 | SPEC-0014-AC-0001, SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0005 | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `96bafab9b4`, 실제 글로 만든 색인                        | Vitest               | `npm run lint`, `npm run typecheck`, `npm run test:unit` (181개 통과), `npm run test:contracts` (39개 통과), `npm run test:integration` (24개 통과), `npm run validate:public-copy`, `npm run build:ci`, `npm run verify:export`                                                        | 0    | PASS    | [content-loader.unit.test.ts](../../../../tests/unit/content-loader.unit.test.ts)        | true     | SPEC-0014-TSK-0001-EV-0001 |
| SPEC-0014-TSK-0001-EV-0013 | SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0006                    | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `96bafab9b4`를 빌드한 `out/`                             | Playwright, Chromium | `npm run test:e2e` (122개 통과)                                                                                                                                                                                                                                                         | 0    | PASS    | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)         | true     | SPEC-0014-TSK-0001-EV-0002 |
| SPEC-0014-TSK-0001-EV-0014 | SPEC-0014-AC-0001, SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0005 | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `1777dd862a`, 실제 글로 만든 색인                        | Vitest               | `npm run lint`, `npm run typecheck`, `npm run test:unit` (181개 통과), `npm run test:contracts` (39개 통과), `npm run test:integration` (24개 통과), `npm run validate:config-contracts`, `npm run validate:public-copy`, `npm run build:ci`, `npm run verify:export`                   | 0    | PASS    | [content-loader.unit.test.ts](../../../../tests/unit/content-loader.unit.test.ts)        | true     | none                       |
| SPEC-0014-TSK-0001-EV-0015 | SPEC-0014-AC-0002, SPEC-0014-AC-0003, SPEC-0014-AC-0004, SPEC-0014-AC-0006                    | SPEC-0014-PLAN-0001-WU-0001 | automated | 커밋 `1777dd862a`을 빌드한 `out/`                             | Playwright, Chromium | `npm run test:e2e` (123개 통과)                                                                                                                                                                                                                                                         | 0    | PASS    | [functional-and-a11y.spec.ts](../../../../tests/e2e/functional-and-a11y.spec.ts)         | true     | none                       |

##### Resolution Links

- `SPEC-0014-TSK-0001-EV-0004`의 실패는 시험 검색어 때문이었습니다. `promethues`로 찾은 문서는 제목과 요약에 `prometheus`가 없어 강조할 자리가 없었습니다. 검색어를 `docekr`로 바꿨고 제품 코드는 고치지 않았습니다. `SPEC-0014-TSK-0001-EV-0005`이 해결합니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent | Acceptance | Evidence                   | Decision                                                                               | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------ | ---------- | -------------------------- | -------------------------------------------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0014-AC-0001 | accept | accepted   | SPEC-0014-TSK-0001-EV-0014 | operator 2026-12-26: "공개된 결과로 SPEC-0013과 SPEC-0014를 수용한 것으로 문서에 기록" | operator    | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0002 | accept | accepted   | SPEC-0014-TSK-0001-EV-0015 | operator 2026-12-26: "공개된 결과로 SPEC-0013과 SPEC-0014를 수용한 것으로 문서에 기록" | operator    | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0003 | accept | accepted   | SPEC-0014-TSK-0001-EV-0015 | operator 2026-12-26: "공개된 결과로 SPEC-0013과 SPEC-0014를 수용한 것으로 문서에 기록" | operator    | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0004 | accept | accepted   | SPEC-0014-TSK-0001-EV-0015 | operator 2026-12-26: "공개된 결과로 SPEC-0013과 SPEC-0014를 수용한 것으로 문서에 기록" | operator    | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0005 | accept | accepted   | SPEC-0014-TSK-0001-EV-0014 | operator 2026-12-26: "공개된 결과로 SPEC-0013과 SPEC-0014를 수용한 것으로 문서에 기록" | operator    | SPEC-0014-TSK-0001 | none          |
| SPEC-0014-AC-0006 | accept | accepted   | SPEC-0014-TSK-0001-EV-0015 | operator 2026-12-26: "공개된 결과로 SPEC-0013과 SPEC-0014를 수용한 것으로 문서에 기록" | operator    | SPEC-0014-TSK-0001 | none          |

##### Remaining Conditions

- 운영자가 2026-12-26에 여섯 기준을 수용했습니다. 이 행은 이 기록을 담은 PR이 병합될 때 효력이 생깁니다. 아래는 알려진 제한입니다.
- 운영자가 수용한 것은 공개된 결과(커밋 `d5624b9d46`의 내용)입니다. 그 뒤의 수정은 아직 공개되지 않았고, 기준의 증거는 수정 뒤의 실행을 가리킵니다.
- 실제 방문자의 검색으로 확인한 것이 아닙니다.
- 390px에서 탭을 고른 채 검색어를 바꾸면 고른 탭이 탭 줄의 보이는 자리 밖으로 밀릴 수 있습니다. `기록`을 고르고 `Kubernetes`를 찾을 때 확인했습니다. 옆으로 밀면 보입니다. 고른 범위는 디자인 시스템의 창이 가지고 있어 이 저장소에서 고치지 못합니다.
- `search.indexes` 설정은 읽는 코드가 없지만 스키마가 요구해 남겼습니다.

#### Handoff

##### Promotion Receipt

| Meaning                                | Owner                                                                                        | Disposition | Target             | Consumer Update                                                                             | Verification            | Accepted By | Residual                                                   |
| -------------------------------------- | -------------------------------------------------------------------------------------------- | ----------- | ------------------ | ------------------------------------------------------------------------------------------- | ----------------------- | ----------- | ---------------------------------------------------------- |
| 검색이 지킬 요구                       | [REQ-0006](../../../01.requirements/0006-full-blog-redesign-ia.md)                           | promoted    | `REQ-0006-FR-0004` | [PROD-AD-0006](../../../02.architecture/01.descriptions/0006-editorial-notebook-product.md) | `npm run validate:docs` | operator    | none                                                       |
| 검색의 동작과 색인 파일                | [PRODUCT.md](../../../../PRODUCT.md)                                                         | promoted    | `PRODUCT.md` 3절   | none                                                                                        | `npm run validate:docs` | operator    | none                                                       |
| 색인을 만드는 방법, 동의어를 더하는 곳 | [GDE-0002](../../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) | promoted    | `GDE-0002`         | none                                                                                        | `npm run validate:docs` | operator    | `.agents/skills/api-doc-standards/SKILL.md`의 옛 색인 설명 |

##### Next Owner

`doc-governor`가 `.agents/skills/api-doc-standards/SKILL.md`의 색인 설명에서 없어진 `weights`를 지웁니다. 운영자의 승인을 받은 별도 변경으로 하며, 패키지를 퇴역시키기 전에 끝냅니다.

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
