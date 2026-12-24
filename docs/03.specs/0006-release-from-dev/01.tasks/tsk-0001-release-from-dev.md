---
title: "dev에서 시작하는 릴리스 실행"
version: "1.0.0"
type: "sdlc/task"
status: "completed"
owner: "devops-implementer"
updated: "2026-12-24"
artifact_id: "SPEC-0006-TSK-0001"
parent_ids: ["SPEC-0006-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request on 2026-12-24: A 방식의 SPEC-0006 초안(Spec, Plan, Task)을 최신 dev에서 만든 새 feature/* 브랜치에 작성"
---

# dev에서 시작하는 릴리스 실행

## 문서 개요

### 목적과 독자

SPEC-0006의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

네 작업 단위의 유일한 실행 기록입니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `3dcda97bc1` (`dev`)
- 근거: 운영자의 2026-12-24 요청 "A 방식의 SPEC-0006 초안(Spec, Plan, Task)을 최신 dev에서 만든 새 feature/* 브랜치에 작성". 운영자는 이어서 "SPEC-0006의 Spec과 Plan을 승인한 것으로 기록하고, 1번과 2번(계약 테스트, 릴리스 workflow, 정책 문서)을 구현해 검증한 뒤 feature/release-from-dev 브랜치에 로컬 커밋"하라고 지시했습니다. 그 뒤 push와 `dev` 대상 PR #175, 리뷰, 지적 수정을 차례로 지시했습니다. 이어서 "최종 diff 검토를 마치셨다면, Spec 1.0.1과 Plan 1.0.2의 문구를 확인하신 것으로 Task에 기록해 feature/release-from-dev에 push한 뒤, CI가 통과하면 PR #175를 dev에 병합"하라고 지시했습니다. 그 뒤 `main` 승격 PR #176의 병합과 첫 실행 확인을 지시했고, "main 브랜치 보호 규칙의 strict를 false로 바꿔 결과를 확인하고, 새 feature/* 브랜치에서 Git 정책의 임시 문장 삭제와 Task 기록을 로컬 커밋"하라고 지시했습니다. 이어서 버전 PR #181의 병합과 승격 PR을 지시했고, "CI가 통과하면 PR #182를 main에 병합해 배포하고 실제 페이지를 확인해 보고"하라고 지시했습니다. 마지막으로 "SPEC-0008의 Spec과 Plan 1.1.1을 승인하고 SPEC-0008의 기준 AC-0001~AC-0003과 SPEC-0006의 기준 AC-0001~AC-0005를 수용한 것으로 문서에 기록해 feature/first-party-updates에 push한 뒤, CI가 통과하면 PR #183을 dev에 병합"하라고 지시했습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0006-PLAN-0001-WU-0001`부터 `SPEC-0006-PLAN-0001-WU-0004`까지 수행해 SPEC-0006의 기준 다섯 개를 확인합니다.

#### Execution Log

##### Work Performed

- `WU-0001`: 계약 테스트를 먼저 바꿔 실패를 확인한 뒤 `release.yml`을 고쳤습니다. 수동 실행을 더하고, `main`에서만 돌게 하고, 대상을 `dev`로 지정했습니다. `main`의 버전에 태그가 있으면 릴리스를 건너뛰는 단계를 넣었고, 테스트가 이 단계의 스크립트를 가짜 `gh`로 실행합니다. 조회가 실패하면 workflow가 멈춥니다.
- `WU-0002`: Git, 품질, 승인 정책과 작업 절차, PROD-AD-0006, RUN-0003을 새 흐름으로 고쳤습니다. 옛 설명이 남아 있던 루트 `README.md`, `ci.yml`과 `pr-review-triage.mjs`의 주석도 고쳤습니다.
- 리뷰: PR #175의 `bf881c03ce`를 읽기 전용 에이전트 네 개가 리뷰했고 아키텍처와 가독성이 수정을 요청했습니다. 라벨이 남아 릴리스가 멈추는 경우의 복구, 버전 PR과 긴급 수정·발행 PR의 최신화, 동기화 순서, 되돌리기를 문서에 더하고 옛 문장을 고쳤습니다. workflow는 concurrency를 ref별로 나누고 기본 토큰을 읽기 전용으로 줄였으며, 계약 테스트는 단계 순서, 조회 주소, 태그 이름 설정까지 확인합니다.
- 재리뷰: 고친 `865f5cbc3c`를 같은 에이전트 네 개가 다시 보고 모두 승인했습니다. 남은 작은 지적으로 라벨을 고칠 버전의 확인 방법, 동기화 확인 시점, 되돌릴 때의 라벨, 임시 문장을 지울 작업 단위를 문서에 적고, 실패를 무시하는 설정을 막는 테스트를 더했습니다. 이 마지막 수정은 에이전트가 다시 보지 않았습니다.
- 승격: PR #176을 `main`에 병합했습니다(`79b2c87430`). 바뀐 workflow의 첫 실행이 성공했고, `dev`를 읽었으며, 0.10.7에 태그가 있어 릴리스 생성을 건너뛰었고, 버전을 올릴 커밋이 없어 버전 PR도 생기지 않았습니다. 바뀐 파일이 모두 배포 제외 대상이라 사이트는 다시 배포되지 않았습니다.
- `WU-0003`: `main`의 `strict`만 `false`로 바꿨습니다. 전후를 비교해 `main`의 다른 규칙과 `dev`의 규칙이 그대로인 것을 확인하고, Git 정책의 임시 문장을 지웠습니다.
- `WU-0004`: 0.10.8을 새 흐름으로 릴리스했습니다. 수동 실행이 버전 PR #181을 `dev`에 열었고, 병합한 뒤 승격 PR #182를 `main`에 병합하자(`f2868bc52f`) 배포, 태그, GitHub Release가 한 번씩 생겼습니다. 태그는 `main`에 포함된 `dd31ebf2b0`을 가리킵니다. 승격 #176과 #182 사이에 `main -> dev` 동기화 PR은 없었습니다.

##### Blockers and Decisions

- 설계: 운영자에게 처음 설명한 A 방식은 토큰을 `dev`에도 열고 태그 단계를 따로 만드는 것이었습니다. Release Please의 코드를 읽어, `main`에서 돌리며 `target-branch`만 `dev`로 지정하면 둘 다 필요 없음을 확인하고 이 방식으로 바꿨습니다. 대신 승격 전 수동 실행이 한 번 필요합니다.
- 확인: `main`에서 돌며 `dev`를 대상으로 삼는 것, 버전 PR을 `dev`에 여는 것, 승격 때 태그가 생기는 것을 모두 실제 실행에서 확인했습니다.
- 결정: 라벨 복구는 드문 실패라 자동화하지 않고 절차로 둡니다. Spec 1.0.1과 Plan 1.0.2에서 실패 처리, 되돌리기, `WU-0003`의 범위 문구를 보완했고 수용 기준은 바꾸지 않았습니다. 운영자가 2026-12-24의 병합 지시에서 이 문구를 확인했습니다.
- 승인: `WU-0003`의 보호 규칙 변경은 Protected state라 운영자가 2026-12-24에 따로 지시했습니다. 이제 Git 정책의 표와 실제 `main` 설정이 같습니다.
- 범위: Plan은 SDLC와 용어집도 고친다고 적었지만, 두 문서의 문장은 새 흐름에서도 맞아 고치지 않았습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                | Work Unit                   | Method      | Input                                                             | Tool and Config                       | Command                                                                                                                                                             | Exit | Result  | Location                                                                                         | Required | Resolves                   |
| -------------------------- | ------------------------------------------------------- | --------------------------- | ----------- | ----------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------------------------------------------------------------ | -------- | -------------------------- |
| SPEC-0006-TSK-0001-EV-0001 | SPEC-0006-AC-0002, SPEC-0006-AC-0004                    | SPEC-0006-PLAN-0001-WU-0001 | automated   | `3dcda97bc1`와 새 테스트만 더한 작업 트리                         | node:test, Node 26.13.1               | `npm run test:workflows` (20개 중 2개 실패)                                                                                                                         | 1    | FAIL    | [validate-pages-workflow.test.mjs](../../../../.github/scripts/validate-pages-workflow.test.mjs) | true     | none                       |
| SPEC-0006-TSK-0001-EV-0002 | SPEC-0006-AC-0002, SPEC-0006-AC-0004                    | SPEC-0006-PLAN-0001-WU-0001 | automated   | `3dcda97bc1`와 커밋 전 작업 트리                                  | node:test, Node 26.13.1               | `npm run test:workflows` (20개 통과)                                                                                                                                | 0    | PASS    | [validate-pages-workflow.test.mjs](../../../../.github/scripts/validate-pages-workflow.test.mjs) | true     | SPEC-0006-TSK-0001-EV-0001 |
| SPEC-0006-TSK-0001-EV-0003 | SPEC-0006-AC-0002                                       | SPEC-0006-PLAN-0001-WU-0001 | observation | `main`의 버전 0.10.7과 GitHub 태그, `3dcda97bc1`                  | GitHub REST API                       | workflow의 `gh api` 조회 두 개를 읽기 전용으로 실행 (0.10.7은 태그 있음, 없는 버전은 빈 목록)                                                                       | 0    | PASS    | [release.yml](../../../../.github/workflows/release.yml)                                         | true     | none                       |
| SPEC-0006-TSK-0001-EV-0004 | SPEC-0006-AC-0005                                       | SPEC-0006-PLAN-0001-WU-0002 | automated   | `3dcda97bc1`와 커밋 전 작업 트리의 `docs/`                        | Stage 99 검사기, Node 26.13.1         | `npm run validate:docs`, `validate-cross-links.mjs`                                                                                                                 | 0    | PASS    | [0004-git.md](../../../00.workspace/03.process/0004-git.md)                                      | true     | none                       |
| SPEC-0006-TSK-0001-EV-0005 | SPEC-0006-AC-0003                                       | SPEC-0006-PLAN-0001-WU-0003 | observation | 설정 변경 전                                                      | GitHub API                            | `gh api` 보호 규칙 조회                                                                                                                                             | none | NOT_RUN | [0004-git.md](../../../00.workspace/03.process/0004-git.md)                                      | true     | none                       |
| SPEC-0006-TSK-0001-EV-0006 | SPEC-0006-AC-0001, SPEC-0006-AC-0002, SPEC-0006-AC-0003 | SPEC-0006-PLAN-0001-WU-0004 | observation | 첫 릴리스 전                                                      | GitHub Actions, Release Please        | `gh run list`, `gh release view`, `git merge-base --is-ancestor`                                                                                                    | none | NOT_RUN | [release.yml](../../../../.github/workflows/release.yml)                                         | true     | none                       |
| SPEC-0006-TSK-0001-EV-0007 | SPEC-0006-AC-0002, SPEC-0006-AC-0004                    | SPEC-0006-PLAN-0001-WU-0001 | automated   | `bf881c03ce`와 보강한 테스트만 더한 작업 트리                     | node:test, Node 26.13.1               | `npm run test:workflows` (20개 중 1개 실패)                                                                                                                         | 1    | FAIL    | [validate-pages-workflow.test.mjs](../../../../.github/scripts/validate-pages-workflow.test.mjs) | true     | none                       |
| SPEC-0006-TSK-0001-EV-0008 | SPEC-0006-AC-0002, SPEC-0006-AC-0004                    | SPEC-0006-PLAN-0001-WU-0001 | automated   | `bf881c03ce`와 리뷰 지적을 고친 작업 트리                         | node:test, Node 26.13.1               | `npm run test:workflows` (20개 통과)                                                                                                                                | 0    | PASS    | [validate-pages-workflow.test.mjs](../../../../.github/scripts/validate-pages-workflow.test.mjs) | true     | SPEC-0006-TSK-0001-EV-0007 |
| SPEC-0006-TSK-0001-EV-0009 | SPEC-0006-AC-0005                                       | SPEC-0006-PLAN-0001-WU-0002 | automated   | `bf881c03ce`와 리뷰 지적을 고친 작업 트리의 `docs/`               | Stage 99 검사기, Node 26.13.1         | `npm run validate:docs`, `validate-cross-links.mjs`                                                                                                                 | 0    | PASS    | [0006-git-workflow.md](../../../00.workspace/03.process/0006-git-workflow.md)                    | true     | none                       |
| SPEC-0006-TSK-0001-EV-0010 | SPEC-0006-AC-0002, SPEC-0006-AC-0004                    | SPEC-0006-PLAN-0001-WU-0001 | automated   | `865f5cbc3c`와 재리뷰 지적을 고친 작업 트리                       | node:test, Node 26.13.1               | `npm run test:workflows` (20개 통과)                                                                                                                                | 0    | PASS    | [validate-pages-workflow.test.mjs](../../../../.github/scripts/validate-pages-workflow.test.mjs) | true     | none                       |
| SPEC-0006-TSK-0001-EV-0011 | SPEC-0006-AC-0005                                       | SPEC-0006-PLAN-0001-WU-0002 | automated   | `865f5cbc3c`와 재리뷰 지적을 고친 작업 트리의 `docs/`             | Stage 99 검사기, Node 26.13.1         | `npm run validate:docs`, `validate-cross-links.mjs`                                                                                                                 | 0    | PASS    | [0006-git-workflow.md](../../../00.workspace/03.process/0006-git-workflow.md)                    | true     | none                       |
| SPEC-0006-TSK-0001-EV-0012 | SPEC-0006-AC-0003                                       | SPEC-0006-PLAN-0001-WU-0003 | observation | `7f56211630`을 승격한 뒤 `main`과 `dev`의 보호 규칙, 변경 전과 후 | GitHub REST API                       | `gh api` 보호 규칙 조회와 전후 비교 (`main`의 `strict`만 `false`로 바뀜)                                                                                            | 0    | PASS    | [0004-git.md](../../../00.workspace/03.process/0004-git.md)                                      | true     | SPEC-0006-TSK-0001-EV-0005 |
| SPEC-0006-TSK-0001-EV-0013 | SPEC-0006-AC-0002                                       | SPEC-0006-PLAN-0001-WU-0004 | observation | `7f56211630`을 승격한 `main`의 `79b2c87430`, 버전 0.10.7          | GitHub Actions, Release Please 17.6.1 | `gh run view 51475032349`, `gh release list` (실행 성공, 새 태그와 버전 PR 없음)                                                                                    | 0    | PASS    | [release.yml](../../../../.github/workflows/release.yml)                                         | true     | none                       |
| SPEC-0006-TSK-0001-EV-0014 | SPEC-0006-AC-0005                                       | SPEC-0006-PLAN-0001-WU-0002 | automated   | `4059d7c18a`의 `docs/`                                            | Stage 99 검사기, Node 26.13.1         | `npm run validate:docs`, `validate-cross-links.mjs`                                                                                                                 | 0    | PASS    | [0004-git.md](../../../00.workspace/03.process/0004-git.md)                                      | true     | none                       |
| SPEC-0006-TSK-0001-EV-0015 | SPEC-0006-AC-0001, SPEC-0006-AC-0002, SPEC-0006-AC-0003 | SPEC-0006-PLAN-0001-WU-0004 | observation | `dd31ebf2b0`을 승격한 `main`의 `f2868bc52f`, 버전 0.10.8          | GitHub Actions, Release Please        | `gh run list` (배포 1회 성공), `gh release view` (0.10.8 하나), `git merge-base --is-ancestor` (태그가 `main`에 있고, #176의 병합 커밋은 `dev`에 없음)              | 0    | PASS    | [release.yml](../../../../.github/workflows/release.yml)                                         | true     | SPEC-0006-TSK-0001-EV-0006 |
| SPEC-0006-TSK-0001-EV-0016 | SPEC-0006-AC-0001, SPEC-0006-AC-0002, SPEC-0006-AC-0003 | SPEC-0006-PLAN-0001-WU-0004 | observation | 승격한 커밋 `7f56211630`(#176)과 `dd31ebf2b0`(#182), 버전 PR #181 | GitHub API                            | `gh pr checks 176`, `gh pr checks 182` (둘 다 `ci`와 `validate` 통과), `gh pr view 181` (대상 `dev`, 04:45:12Z 병합), `gh release list` (0.10.8은 04:50:36Z에 생김) | 0    | PASS    | [release.yml](../../../../.github/workflows/release.yml)                                         | true     | none                       |

##### Resolution Links

`EV-0002`는 `EV-0001`과 같은 테스트를 workflow를 고친 뒤 실행한 결과입니다. `EV-0008`은 리뷰 뒤 보강한 테스트의 실패(`EV-0007`)를 workflow를 고쳐 해결한 결과입니다. `EV-0012`는 설정을 바꾼 뒤 `EV-0005`의 조회를 실행한 결과입니다. `EV-0015`는 첫 릴리스 뒤 `EV-0006`의 조회를 실행한 결과입니다. `EV-0016`은 두 승격의 필수 검사와 버전 PR의 대상을 확인한 결과입니다. 0.10.8 릴리스는 버전 PR이 `dev`에 병합된 때가 아니라 5분 뒤 `main`으로 승격한 다음에 생겼습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent | Acceptance | Evidence                                                                                                                                   | Decision                                                                                          | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0006-AC-0001 | accept | accepted   | SPEC-0006-TSK-0001-EV-0015, SPEC-0006-TSK-0001-EV-0016                                                                                     | operator 2026-12-24: "SPEC-0008의 기준 AC-0001~AC-0003과 SPEC-0006의 기준 AC-0001~AC-0005를 수용" | operator    | SPEC-0006-TSK-0001 | none          |
| SPEC-0006-AC-0002 | accept | accepted   | SPEC-0006-TSK-0001-EV-0003, SPEC-0006-TSK-0001-EV-0015, SPEC-0006-TSK-0001-EV-0016, SPEC-0006-TSK-0001-EV-0010, SPEC-0006-TSK-0001-EV-0013 | operator 2026-12-24: "SPEC-0008의 기준 AC-0001~AC-0003과 SPEC-0006의 기준 AC-0001~AC-0005를 수용" | operator    | SPEC-0006-TSK-0001 | none          |
| SPEC-0006-AC-0003 | accept | accepted   | SPEC-0006-TSK-0001-EV-0015, SPEC-0006-TSK-0001-EV-0016, SPEC-0006-TSK-0001-EV-0012                                                         | operator 2026-12-24: "SPEC-0008의 기준 AC-0001~AC-0003과 SPEC-0006의 기준 AC-0001~AC-0005를 수용" | operator    | SPEC-0006-TSK-0001 | none          |
| SPEC-0006-AC-0004 | accept | accepted   | SPEC-0006-TSK-0001-EV-0010                                                                                                                 | operator 2026-12-24: "SPEC-0008의 기준 AC-0001~AC-0003과 SPEC-0006의 기준 AC-0001~AC-0005를 수용" | operator    | SPEC-0006-TSK-0001 | none          |
| SPEC-0006-AC-0005 | accept | accepted   | SPEC-0006-TSK-0001-EV-0011, SPEC-0006-TSK-0001-EV-0014                                                                                     | operator 2026-12-24: "SPEC-0008의 기준 AC-0001~AC-0003과 SPEC-0006의 기준 AC-0001~AC-0005를 수용" | operator    | SPEC-0006-TSK-0001 | none          |

##### Remaining Conditions

- 운영자가 2026-12-24에 SPEC-0006-AC-0001부터 SPEC-0006-AC-0005까지 수용했습니다. 이 행은 PR #183이 병합될 때 효력이 생깁니다. `AC-0003`의 두 승격 중 #176은 `strict`를 끄기 전, #182는 끈 뒤에 병합했으며, 이 사실은 수용 전에 운영자에게 보고했습니다.

#### Handoff

##### Promotion Receipt

| Meaning                                                                                            | Owner                                                                | Disposition | Target        | Consumer Update                                                            | Verification            | Accepted By | Residual |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------- | ------------- | -------------------------------------------------------------------------- | ----------------------- | ----------- | -------- |
| 버전은 `dev`에서 올리고 승격이 릴리스를 만들며, 동기화는 `hotfix/*`와 `publication/*`에만 필요하다 | [WS-PRC-0004](../../../00.workspace/03.process/0004-git.md)          | promoted    | `WS-PRC-0004` | 품질 정책의 CI 표, PROD-AD-0006, RUN-0003, `release.yml`과 `ci.yml`의 주석 | `npm run validate:docs` | operator    | none     |
| 릴리스와 승격의 승인 시점                                                                          | [WS-QUA-0003](../../../00.workspace/04.quality/0003-approval.md)     | promoted    | `WS-QUA-0003` | WS-PRC-0006                                                                | `npm run validate:docs` | operator    | none     |
| 승격 전 릴리스 PR 갱신과 `main` 확인 절차                                                          | [WS-PRC-0006](../../../00.workspace/03.process/0006-git-workflow.md) | promoted    | `WS-PRC-0006` | RUN-0003                                                                   | `npm run validate:docs` | operator    | none     |

##### Next Owner

없습니다. 패키지는 퇴역을 기다립니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0006-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0006](../spec.md) — 상위 명세

### 외부 근거

Release Please의 동작 근거는 [SPEC-0006](../spec.md)의 외부 근거에 있습니다.
