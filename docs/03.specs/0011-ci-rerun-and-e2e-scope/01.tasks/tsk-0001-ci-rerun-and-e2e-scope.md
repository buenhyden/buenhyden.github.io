---
title: "CI 재실행과 브라우저 검사의 범위 실행"
version: "1.0.0"
type: "sdlc/task"
status: "completed"
owner: "devops-implementer"
updated: "2026-12-29"
artifact_id: "SPEC-0011-TSK-0001"
parent_ids: ["SPEC-0011-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Approved by the operator on 2026-12-25: 위 계획대로 파일을 수정·생성하고, 커밋과 푸시를 거쳐 dev 대상 PR을 연 뒤, 그 PR의 본문 편집과 CI 수동 실행으로 시험까지 진행"
---

# CI 재실행과 브라우저 검사의 범위 실행

## 문서 개요

### 목적과 독자

SPEC-0011의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

네 작업 단위의 유일한 실행 기록입니다. `dev`와 `main` 병합, 배포, 보호 설정 변경은 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `2de7ababb7` (`dev`)
- 승인: 운영자의 2026-12-25 지시 "위 계획대로 파일을 수정·생성하고, 커밋과 푸시를 거쳐 dev 대상 PR을 연 뒤, 그 PR의 본문 편집과 CI 수동 실행으로 시험까지 진행". 승인한 것은 대화로 보고한 계획이며, 이 Spec과 Plan은 그 계획을 옮겨 적은 것입니다.
- 개정의 승인: 운영자의 2026-12-25 답 "PR #212를 dev에 병합. 동의". AC-0001을 PR 댓글 방식으로 바꾸고 템플릿과 가이드를 별도 PR로 고치는 제안에 대한 답입니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0011-PLAN-0001-WU-0001`, `SPEC-0011-PLAN-0001-WU-0002`, `SPEC-0011-PLAN-0001-WU-0003`, `SPEC-0011-PLAN-0001-WU-0004`를 수행해 SPEC-0011의 기준 다섯 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: workflow, 분류기, 테스트, 문서와 최근 CI 기록을 읽고 초안을 썼습니다.
- 재실행(되돌림): 본문만 고친 PR 이벤트에서 모든 job을 건너뛰게 했으나 병합을 막는 문제가 나와 되돌렸습니다. 아래 "본문 편집 조건을 되돌림"에 적었습니다.
- 브라우저 검사: 이야기 페이지의 화면 검사 24개에 `@story-matrix`를 달고 `publication/*` PR에서만 뺍니다. 91개 중 67개가 남습니다.
- Dependabot: 사이트에 영향을 주면 `dev` 대상이어도 빌드, 내보내기 검사, 브라우저 검사를 고릅니다.
- 배포 제외: 파일 세 개를 더하고, 배포를 일으키는 추적 파일이 모두 배포 전 검증을 고르는지 보는 계약 테스트를 더했습니다. 이 테스트는 고치기 전에 그 세 파일을 정확히 짚으며 실패했습니다.
- 정리: 쓰는 곳이 없던 job 출력 `pr_size`와 `risk_tier`를 지웠습니다. PR 요약 표시는 그대로입니다.
- 문서: 품질 정책, 검증과 Git 절차, 리뷰 가이드, PR 템플릿과 README를 새 동작에 맞췄습니다.
- 본문 편집 시험(PR #212): 첫 실행 [51716882800](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51716882800)이 도는 중에 본문을 고쳤습니다. 본문 편집 실행 [51716966245](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51716966245)은 모든 job을 건너뛰었고 첫 실행은 끝까지 돌아 성공했습니다.
- 실패 시험: 제목을 형식에 어긋나게 바꿔 [51717291919](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51717291919)의 `ci`를 실패시켰습니다. 이어서 본문만 고친 [51717891985](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51717891985)은 건너뛰었고, 병합 상태는 `BLOCKED`, 검사 종합은 `FAILURE`로 남았습니다. 그 뒤 제목을 되돌렸습니다. 같은 커밋에서 나중에 끝난 수동 실행의 `ci` 성공도 이 실패를 가리지 않았습니다.
- 동시 실행 수 시험: 커밋 `db28d9253e`에서 워커 4개로 세 번([51718642400](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51718642400), [51719404197](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51719404197), [51719977956](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51719977956)) 돌려 3.3분, 2.5분, 3.3분이 걸렸고 재시도는 없었습니다. 워커 2개는 3.6분과 3.1분(PR #211)이어서 "세 번 연속 더 빠를 때만"이라는 조건을 채우지 못했습니다. 2개를 유지합니다.
- 본문 편집 조건을 되돌림: `ci`가 성공해 병합할 수 있던(`CLEAN`) PR #212가 본문만 고친 뒤 `BLOCKED`가 되었고 70초 뒤에도 같았습니다. 전체 검사를 다시 돌리면 `CLEAN`으로 돌아왔습니다. 같은 커밋에서 성공 [51720925295](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51720925295), 본문 편집 [51720931334](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51720931334)(막힘), 전체 재실행 [51721231769](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51721231769)(풀림), 본문 편집 [51721450893](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51721450893)(다시 막힘)의 순서로 보았습니다. GitHub가 마지막 실행에서 필수 검사 `ci`를 찾지 못한 것으로 보입니다. 병합 직전에 본문을 고치는 절차와 맞지 않아 Plan의 대비책대로 이 조건만 되돌렸습니다. 지금은 본문 편집이 예전처럼 전체 검사를 다시 돌립니다.
- 리뷰 기록의 자리: PR 템플릿, 리뷰 가이드, Git 절차, 품질 정책이 PR을 연 뒤의 리뷰와 추가 검증을 댓글에 남기도록 안내합니다. CI workflow는 바꾸지 않았습니다.
- 댓글 시험: PR #213의 `ci`가 성공하고 `CLEAN`일 때 [리뷰 댓글](https://github.com/buenhyden/buenhyden.github.io/pull/213#issuecomment-8055822413)을 남겼습니다. 50초 뒤에도 새 실행이 없었고 `CLEAN`도 그대로였습니다. 재검토의 댓글에서도 같았습니다. PR #213의 마지막 커밋 `b7eb7b9ee2`는 `EV-0020`의 작업 단위를 잘못 적어 패키지 검사에 걸렸습니다. 커밋한 증거 행은 고칠 수 없어 그 앞의 `b4733d762f`에서 새 브랜치를 만들어 이어 갔고, PR #213은 병합하지 않습니다.
- 승격과 발행 PR 확인: PR #216으로 `dev`를 `main`에 승격했고(`43d8a21d46`) 배포 [51728368988](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51728368988)의 빌드, 배포, 공개 사이트 확인이 모두 성공했습니다. 이어 발행 PR #211을 최신 `main`으로 갱신하니 [51728405833](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51728405833)에서 화면 검사 24개를 뺀 67개가 47초에 통과했습니다. 갱신 전에는 91개에 3.6분이 걸렸습니다. 승격 PR의 [51727635456](https://github.com/buenhyden/buenhyden.github.io/actions/runs/51727635456)은 91개를 모두 실행했습니다.

##### Blockers and Decisions

- 리뷰가 찾은 결함: workflow의 `startsWith`는 대소문자를 가리지 않고 경로 검사는 가립니다. `Publication/x` 같은 브랜치는 경로 검사를 피하면서 화면 검사도 뺄 수 있었습니다. 경로 검사가 정한 값을 workflow가 읽게 고쳤습니다.
- SPEC-0011-AC-0001의 개정: 본문 편집 대신 PR 댓글에 리뷰를 기록하는 방식으로 Spec과 Plan을 고쳤습니다. 운영자가 2026-12-25에 "PR #212를 dev에 병합. 동의"로 이 방식을 승인해 `blocked`에서 `in-progress`로 돌아왔습니다. 승인한 것은 대화로 제안한 방식이며, Spec의 문장은 그 제안을 옮겨 적은 것입니다. 템플릿과 절차의 변경은 개정과 같은 커밋에 담겼습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                | Work Unit                   | Method      | Input                                                                                                                                                        | Tool and Config                                         | Command                                                                                                                                                                                               | Exit | Result  | Location                                                                                         | Required | Resolves                   |
| -------------------------- | ------------------------------------------------------- | --------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------------------------------------------------------------ | -------- | -------------------------- |
| SPEC-0011-TSK-0001-EV-0001 | SPEC-0011-AC-0002, SPEC-0011-AC-0003, SPEC-0011-AC-0004 | SPEC-0011-PLAN-0001-WU-0001 | automated   | `.github/`, `scripts/lib/git/`                                                                                                                               | node:test, ESLint, tsc, Vitest                          | `npm run test:workflows`, `npm run lint`, `npm run typecheck`                                                                                                                                         | none | NOT_RUN | none                                                                                             | true     | none                       |
| SPEC-0011-TSK-0001-EV-0002 | SPEC-0011-AC-0005                                       | SPEC-0011-PLAN-0001-WU-0002 | automated   | `docs/`                                                                                                                                                      | 문서 검사기                                             | `npm run validate:docs`, `validate-cross-links.mjs`                                                                                                                                                   | none | NOT_RUN | none                                                                                             | true     | none                       |
| SPEC-0011-TSK-0001-EV-0003 | SPEC-0011-AC-0001                                       | SPEC-0011-PLAN-0001-WU-0003 | observation | 실제 PR의 본문 편집                                                                                                                                          | GitHub Actions                                          | `gh pr edit`, `gh run list`, `gh run view`                                                                                                                                                            | none | NOT_RUN | none                                                                                             | true     | none                       |
| SPEC-0011-TSK-0001-EV-0004 | SPEC-0011-AC-0002                                       | SPEC-0011-PLAN-0001-WU-0003 | automated   | 실제 PR 브랜치의 CI 수동 실행                                                                                                                                | GitHub Actions, Playwright                              | `gh workflow run ci.yml`                                                                                                                                                                              | none | NOT_RUN | none                                                                                             | true     | none                       |
| SPEC-0011-TSK-0001-EV-0005 | SPEC-0011-AC-0002, SPEC-0011-AC-0003, SPEC-0011-AC-0004 | SPEC-0011-PLAN-0001-WU-0001 | review      | 커밋 `c2535d6a48`의 변경 (변경 요청)                                                                                                                         | 읽기 전용 `code-reviewer` 에이전트                      | none                                                                                                                                                                                                  | none | FAIL    | [ci.yml](../../../../.github/workflows/ci.yml)                                                   | true     | none                       |
| SPEC-0011-TSK-0001-EV-0006 | SPEC-0011-AC-0002, SPEC-0011-AC-0003, SPEC-0011-AC-0004 | SPEC-0011-PLAN-0001-WU-0001 | automated   | 커밋 `cc1d08b802`의 `.github/`, `scripts/`, `tests/`                                                                                                         | node:test, ESLint, hy-ds-guard, tsc, Vitest, Playwright | `npm run test:workflows` (23개), `npm run lint`, `npm run typecheck`, `npm run test:unit` (108개), `npm run test:integration` (23개), `npx playwright test --list --grep-invert @story-matrix` (67개) | 0    | PASS    | [validate-pages-workflow.test.mjs](../../../../.github/scripts/validate-pages-workflow.test.mjs) | true     | SPEC-0011-TSK-0001-EV-0001 |
| SPEC-0011-TSK-0001-EV-0007 | SPEC-0011-AC-0005                                       | SPEC-0011-PLAN-0001-WU-0002 | automated   | 커밋 `cc1d08b802`의 `docs/`, `README.md`, `tests/README.md`                                                                                                  | 문서 검사기                                             | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-package-coherence.mjs --check`, `npm run validate:boundary`                                                                               | 0    | PASS    | [0002-quality.md](../../../00.workspace/04.quality/0002-quality.md)                              | true     | SPEC-0011-TSK-0001-EV-0002 |
| SPEC-0011-TSK-0001-EV-0008 | SPEC-0011-AC-0001                                       | SPEC-0011-PLAN-0001-WU-0003 | observation | PR #212의 커밋 `c2535d6a48`에서 본문 편집 두 번과 일부러 실패시킨 `ci`                                                                                       | GitHub Actions, `dev` 보호 규칙                         | `gh pr edit 212 --body-file`, `gh pr view 212 --json mergeStateStatus`                                                                                                                                | 0    | PASS    | [ci.yml](../../../../.github/workflows/ci.yml)                                                   | true     | SPEC-0011-TSK-0001-EV-0003 |
| SPEC-0011-TSK-0001-EV-0009 | SPEC-0011-AC-0002                                       | SPEC-0011-PLAN-0001-WU-0003 | automated   | 커밋 `c2535d6a48`의 CI 수동 실행 51717186090 (워커 2개, 91개 통과)                                                                                           | GitHub Actions, Playwright                              | `gh workflow run ci.yml`                                                                                                                                                                              | 0    | PASS    | [ci.yml](../../../../.github/workflows/ci.yml)                                                   | true     | SPEC-0011-TSK-0001-EV-0004 |
| SPEC-0011-TSK-0001-EV-0010 | SPEC-0011-AC-0002, SPEC-0011-AC-0003, SPEC-0011-AC-0004 | SPEC-0011-PLAN-0001-WU-0001 | review      | 커밋 `db28d9253e`의 변경 (승인)                                                                                                                              | 읽기 전용 `code-reviewer` 에이전트                      | none                                                                                                                                                                                                  | none | PASS    | [ci.yml](../../../../.github/workflows/ci.yml)                                                   | true     | SPEC-0011-TSK-0001-EV-0005 |
| SPEC-0011-TSK-0001-EV-0011 | SPEC-0011-AC-0001                                       | SPEC-0011-PLAN-0001-WU-0003 | observation | PR #212의 커밋 `eb12811edf`에서 `ci`가 성공한 뒤의 본문 편집                                                                                                 | GitHub Actions, `dev` 보호 규칙                         | `gh pr edit 212 --body-file`, `gh pr view 212 --json mergeStateStatus`                                                                                                                                | 0    | FAIL    | [ci.yml](../../../../.github/workflows/ci.yml)                                                   | true     | none                       |
| SPEC-0011-TSK-0001-EV-0012 | SPEC-0011-AC-0002, SPEC-0011-AC-0003, SPEC-0011-AC-0004 | SPEC-0011-PLAN-0001-WU-0001 | automated   | 본문 편집 조건을 되돌린 커밋 `ae242b836b`                                                                                                                    | node:test, ESLint                                       | `npm run test:workflows` (22개), `npx eslint .github/scripts`                                                                                                                                         | 0    | PASS    | [validate-pages-workflow.test.mjs](../../../../.github/scripts/validate-pages-workflow.test.mjs) | true     | none                       |
| SPEC-0011-TSK-0001-EV-0013 | SPEC-0011-AC-0002, SPEC-0011-AC-0003, SPEC-0011-AC-0004 | SPEC-0011-PLAN-0001-WU-0001 | automated   | 커밋 `c63a65715e`의 `.github/`, `scripts/`, `tests/`                                                                                                         | node:test, ESLint, hy-ds-guard, tsc, Vitest             | `npm run test:workflows` (22개), `npm run lint`, `npm run typecheck`, `npm run test:unit` (108개)                                                                                                     | 0    | PASS    | [validate-pages-workflow.test.mjs](../../../../.github/scripts/validate-pages-workflow.test.mjs) | true     | none                       |
| SPEC-0011-TSK-0001-EV-0014 | SPEC-0011-AC-0005                                       | SPEC-0011-PLAN-0001-WU-0002 | automated   | 커밋 `c63a65715e`의 `docs/`, `README.md`, `tests/README.md`                                                                                                  | 문서 검사기                                             | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-package-coherence.mjs --check`, `npm run validate:boundary`                                                                               | 0    | PASS    | [0002-quality.md](../../../00.workspace/04.quality/0002-quality.md)                              | true     | none                       |
| SPEC-0011-TSK-0001-EV-0015 | SPEC-0011-AC-0002, SPEC-0011-AC-0003, SPEC-0011-AC-0004 | SPEC-0011-PLAN-0001-WU-0001 | review      | 커밋 `63e1a8311d`의 변경 (코드 승인, AC-0001 제외)                                                                                                           | 읽기 전용 `code-reviewer` 에이전트                      | none                                                                                                                                                                                                  | none | PASS    | [ci.yml](../../../../.github/workflows/ci.yml)                                                   | true     | none                       |
| SPEC-0011-TSK-0001-EV-0016 | SPEC-0011-AC-0005                                       | SPEC-0011-PLAN-0001-WU-0004 | review      | 커밋 `940cbc555e`의 문서 (변경 요청)                                                                                                                         | 읽기 전용 `code-reviewer` 에이전트                      | none                                                                                                                                                                                                  | none | FAIL    | [0006-git-workflow.md](../../../00.workspace/03.process/0006-git-workflow.md)                    | true     | none                       |
| SPEC-0011-TSK-0001-EV-0017 | SPEC-0011-AC-0001                                       | SPEC-0011-PLAN-0001-WU-0004 | observation | PR #213의 커밋 `940cbc555e`에서 `ci`가 성공한 뒤의 리뷰 댓글                                                                                                 | GitHub Actions, `dev` 보호 규칙                         | `gh pr comment 213 --body-file`, `gh run list`, `gh pr view 213 --json mergeStateStatus`                                                                                                              | 0    | PASS    | [0006-git-workflow.md](../../../00.workspace/03.process/0006-git-workflow.md)                    | true     | none                       |
| SPEC-0011-TSK-0001-EV-0018 | SPEC-0011-AC-0001, SPEC-0011-AC-0005                    | SPEC-0011-PLAN-0001-WU-0004 | automated   | 커밋 `e27342745d`의 `docs/`, `.github/`                                                                                                                      | 문서 검사기, node:test                                  | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-package-coherence.mjs --check`, `npm run validate:boundary`, `npm run test:workflows` (22개)                                              | 0    | PASS    | [0006-git-workflow.md](../../../00.workspace/03.process/0006-git-workflow.md)                    | true     | none                       |
| SPEC-0011-TSK-0001-EV-0019 | SPEC-0011-AC-0005                                       | SPEC-0011-PLAN-0001-WU-0004 | review      | 커밋 `b4733d762f`의 문서 (승인)                                                                                                                              | 읽기 전용 `code-reviewer` 에이전트                      | none                                                                                                                                                                                                  | none | PASS    | [0006-git-workflow.md](../../../00.workspace/03.process/0006-git-workflow.md)                    | true     | SPEC-0011-TSK-0001-EV-0016 |
| SPEC-0011-TSK-0001-EV-0020 | SPEC-0011-AC-0001                                       | SPEC-0011-PLAN-0001-WU-0003 | observation | PR #213의 커밋 `b4733d762f`에서 `ci`가 성공한 뒤의 두 번째 리뷰 댓글                                                                                         | GitHub Actions, `dev` 보호 규칙                         | `gh pr comment 213 --body-file`, `gh run list`, `gh pr view 213 --json mergeStateStatus`                                                                                                              | 0    | PASS    | [0006-git-workflow.md](../../../00.workspace/03.process/0006-git-workflow.md)                    | true     | SPEC-0011-TSK-0001-EV-0011 |
| SPEC-0011-TSK-0001-EV-0021 | SPEC-0011-AC-0002                                       | SPEC-0011-PLAN-0001-WU-0003 | observation | 발행 PR #211의 커밋 `032e0d76fa` (실행 51728405833, 67개 통과)와 승격 PR #216의 커밋 `0ab6b2ef79` (실행 51727635456, 91개 통과)                              | GitHub Actions, Playwright (워커 2개)                   | `gh pr update-branch 211`, `gh run view --log`                                                                                                                                                        | 0    | PASS    | [ci.yml](../../../../.github/workflows/ci.yml)                                                   | true     | none                       |
| SPEC-0011-TSK-0001-EV-0022 | SPEC-0011-AC-0004                                       | SPEC-0011-PLAN-0001-WU-0001 | observation | Dependabot PR #253의 커밋 `d8d042e57c` (실행 52070403920, `dev` 대상, `package.json`과 `package-lock.json` 변경). `Release Static Export & Browser E2E` 통과 | GitHub Actions                                          | `gh pr checks 253`                                                                                                                                                                                    | 0    | PASS    | [ci.yml](../../../../.github/workflows/ci.yml)                                                   | true     | none                       |

##### Resolution Links

`EV-0006`부터 `EV-0009`는 초안의 `NOT_RUN` 행을 실제로 실행한 결과입니다. `EV-0005`의 첫 리뷰가 지적한 우회로를 고친 뒤 같은 리뷰어가 `EV-0010`에서 승인했습니다. `cc1d08b802`는 그 뒤 `playwright.config.ts`를 `dev`와 같은 값으로 되돌린 것뿐입니다. `EV-0009`의 실행 뒤 `tests/e2e/`에서는 주석만 바뀌었습니다.

`EV-0008`은 실패한 `ci`가 막힌 채로 남은 것만 보았고, 성공한 뒤의 본문 편집은 보지 않았습니다. 그래서 그 `PASS`는 AC-0001의 근거가 되지 못하며 `EV-0011`이 바로잡습니다. `EV-0006`과 `EV-0010`이 본 본문 편집 조건도 지금은 없습니다. 나머지 조건과 문서는 `EV-0013`과 `EV-0014`에서 다시 확인했습니다. `EV-0015` 뒤의 변경은 그 리뷰의 지적을 반영한 주석, 색인 문장, 계약 검사 한 줄과 이 기록입니다.

`EV-0003`, `EV-0008`, `EV-0011`은 AC-0001의 옛 문장(본문 편집)을 시험한 것입니다. 개정한 문장은 `EV-0017`과 `EV-0020`에서 확인했습니다. `EV-0016`이 지적한 기록의 신뢰 기준은 커밋 `e27342745d`에서 저장소 소유자 계정으로 좁혔습니다. Spec 문장도 함께 고쳤으며, 운영자가 승인한 방식은 바꾸지 않았습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent | Acceptance | Evidence                   | Decision                                                                                                      | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------ | ---------- | -------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0011-AC-0001 | accept | accepted   | SPEC-0011-TSK-0001-EV-0020 | operator 2026-12-25: "SPEC-0011의 기준 1, 3, 5번을 3번의 버전 변경 예외까지 포함해 수용한 것으로 Task에 기록" | operator    | SPEC-0011-TSK-0001 | none          |
| SPEC-0011-AC-0002 | accept | accepted   | SPEC-0011-TSK-0001-EV-0021 | operator 2026-12-25: "기준 2번을 수용한 것으로 위 실행 결과와 함께 Task에 기록"                               | operator    | SPEC-0011-TSK-0001 | none          |
| SPEC-0011-AC-0003 | accept | accepted   | SPEC-0011-TSK-0001-EV-0013 | operator 2026-12-25: "SPEC-0011의 기준 1, 3, 5번을 3번의 버전 변경 예외까지 포함해 수용한 것으로 Task에 기록" | operator    | SPEC-0011-TSK-0001 | none          |
| SPEC-0011-AC-0004 | accept | accepted   | SPEC-0011-TSK-0001-EV-0022 | operator 2026-12-29: "예" (남은 기준을 제안한 조건대로 수용할지 물은 데 대한 답)                              | operator    | SPEC-0011-TSK-0001 | none          |
| SPEC-0011-AC-0005 | accept | accepted   | SPEC-0011-TSK-0001-EV-0018 | operator 2026-12-25: "SPEC-0011의 기준 1, 3, 5번을 3번의 버전 변경 예외까지 포함해 수용한 것으로 Task에 기록" | operator    | SPEC-0011-TSK-0001 | none          |

##### Remaining Conditions

- 운영자가 2026-12-25에 AC-0001, AC-0003, AC-0005를 수용했고 PR #215의 병합(`0ab6b2ef79`)으로 확정됐습니다. 같은 날 AC-0002도 수용했으며, 그 행은 이 기록을 담은 PR이 병합될 때 효력이 생깁니다.
- AC-0003은 예외 하나를 포함해 수용했습니다. 버전만 바꾸는 변경(릴리스 PR)은 배포를 일으키지만 배포 전 빌드와 브라우저 검사를 거치지 않습니다.
- AC-0004는 Dependabot PR #253의 실제 실행(`EV-0022`)을 근거로 운영자가 2026-12-29에 수용했습니다. 이 행은 이 기록을 담은 PR이 병합될 때 효력이 생깁니다.
- PR #212(`b82e402191`)와 PR #213을 대신한 PR #214(`96c61bf14b`)는 운영자의 승인으로 `dev`에 병합했고, PR #216으로 `main`에 승격해 배포했습니다.

#### Handoff

##### Promotion Receipt

| Meaning                         | Owner                                                                         | Disposition | Target        | Consumer Update                                           | Verification            | Accepted By | Residual |
| ------------------------------- | ----------------------------------------------------------------------------- | ----------- | ------------- | --------------------------------------------------------- | ----------------------- | ----------- | -------- |
| 단계별 검사 배치와 재실행 조건  | [WS-QUA-0002](../../../00.workspace/04.quality/0002-quality.md)               | promoted    | `WS-QUA-0002` | none                                                      | `npm run validate:docs` | operator    | none     |
| PR 전에 실행하는 문서 이력 검사 | [WS-QUA-0001](../../../00.workspace/04.quality/0001-validation.md)            | promoted    | `WS-QUA-0001` | none                                                      | `npm run validate:docs` | operator    | none     |
| 병합 직전의 리뷰 기록 확인      | [WS-PRC-0006](../../../00.workspace/03.process/0006-git-workflow.md)          | promoted    | `WS-PRC-0006` | none                                                      | `npm run validate:docs` | operator    | none     |
| 등급별 리뷰 기록과 그 자리      | [GDE-0003](../../../05.operations/01.guides/0003-code-review-and-pr-guide.md) | promoted    | `GDE-0003`    | [PR 템플릿](../../../../.github/pull_request_template.md) | `npm run validate:docs` | operator    | none     |

##### Next Owner

없습니다. 패키지는 퇴역을 기다립니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0011-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0011](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
