---
title: "CI 재실행과 브라우저 검사의 범위 구현 계획"
version: "1.1.1"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-25"
artifact_id: "SPEC-0011-PLAN-0001"
parent_ids: ["SPEC-0011"]
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Approved by the operator on 2026-12-25: 위 계획대로 파일을 수정·생성하고, 커밋과 푸시를 거쳐 dev 대상 PR을 연 뒤, 그 PR의 본문 편집과 CI 수동 실행으로 시험까지 진행; revision approved on 2026-12-25: 동의 (review records in pull request comments)"
---

# CI 재실행과 브라우저 검사의 범위 구현 계획

## 문서 개요

### 목적과 독자

[SPEC-0011](spec.md)을 구현하고 확인하는 순서입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 `2de7ababb7` 위에서 작업합니다. 이 계획은 어떤 행동도 승인하지 않습니다.
`dev`와 `main` 병합, 배포, 보호 설정 변경은 운영자의 승인을 따로 받습니다.

### 본문과 규칙

#### Overview

##### Constraints

- 필수 검사의 이름 `ci`와 `validate`는 그대로 둡니다. 이름이 바뀌면 모든 PR의 병합이 막힙니다.
- 새 의존성, 새 workflow, 새 비밀값은 없습니다.
- 브라우저 검사의 동시 실행 수는 CI에서 3회 연속 재시도 없이 더 빠를 때만 2에서 4로 올립니다.

#### Dependencies

##### Shared Resources

`.github/workflows/ci.yml`과 계약 테스트를 두 작업 단위가 함께 씁니다. 차례로 작업해 충돌을 피합니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                              | Depends On                  | Owner                                                             | Write Scope                                                                                | Acceptance                                              | Checks                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------- | ---------------------------------------------------------- |
| SPEC-0011-PLAN-0001-WU-0001 | workflow, 분류기, 화면 검사가 계약대로 돌고 계약 테스트가 이를 지킨다                                | none                        | [SPEC-0011-TSK-0001](01.tasks/tsk-0001-ci-rerun-and-e2e-scope.md) | `.github/**`, `scripts/lib/git/**`, `tests/**`, `playwright.config.ts`, `docs/03.specs/**` | SPEC-0011-AC-0002, SPEC-0011-AC-0003, SPEC-0011-AC-0004 | SPEC-0011-PLAN-0001-CHK-0001, SPEC-0011-PLAN-0001-CHK-0002 |
| SPEC-0011-PLAN-0001-WU-0002 | 정책, 절차, 가이드와 PR 템플릿이 새 동작을 설명한다                                                  | SPEC-0011-PLAN-0001-WU-0001 | [SPEC-0011-TSK-0001](01.tasks/tsk-0001-ci-rerun-and-e2e-scope.md) | `docs/**`, `README.md`, `tests/README.md`, `.github/pull_request_template.md`              | SPEC-0011-AC-0005                                       | SPEC-0011-PLAN-0001-CHK-0004                               |
| SPEC-0011-PLAN-0001-WU-0003 | 실제 PR의 본문 편집과 CI 수동 실행으로 필수 검사와 브라우저 검사의 동작을 확인한다                   | SPEC-0011-PLAN-0001-WU-0002 | [SPEC-0011-TSK-0001](01.tasks/tsk-0001-ci-rerun-and-e2e-scope.md) | `playwright.config.ts`, `docs/03.specs/**`                                                 | SPEC-0011-AC-0001, SPEC-0011-AC-0002                    | SPEC-0011-PLAN-0001-CHK-0003                               |
| SPEC-0011-PLAN-0001-WU-0004 | 리뷰 기록을 PR 댓글로 옮긴 템플릿과 절차가 있고, 실제 PR에서 댓글이 검사를 바꾸지 않는 것을 확인한다 | SPEC-0011-PLAN-0001-WU-0003 | [SPEC-0011-TSK-0001](01.tasks/tsk-0001-ci-rerun-and-e2e-scope.md) | `docs/**`, `.github/pull_request_template.md`                                              | SPEC-0011-AC-0001, SPEC-0011-AC-0005                    | SPEC-0011-PLAN-0001-CHK-0003, SPEC-0011-PLAN-0001-CHK-0004 |

##### Dependency Edges

- `WU-0003`은 PR이 있어야 시작할 수 있습니다. PR의 workflow는 병합 전에도 새 파일로 돕니다.
- 본문 편집에서 CI를 건너뛰는 조건은 `WU-0003`의 시험에서 병합을 막아 되돌렸습니다. `WU-0004`가 다른 방법으로 같은 목적을 채웁니다.
- 되돌릴 때는 작업 단위의 커밋을 revert합니다. 배포된 사이트에는 영향이 없습니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                                      | Input                       | Trust Boundary | Required When | Evidence                                            |
| ---------------------------- | -------------------------------------------------------------- | --------------------------- | -------------- | ------------- | --------------------------------------------------- |
| SPEC-0011-PLAN-0001-CHK-0001 | workflow의 조건과 이름, 배포 제외 경로가 계약과 같다           | `.github/`                  | 로컬, CI       | PR 전         | `npm run test:workflows`                            |
| SPEC-0011-PLAN-0001-CHK-0002 | 분류기와 테스트 코드가 규칙을 지킨다                           | `scripts/lib/git/`, `tests` | 로컬, CI       | PR 전         | `npm run lint`, `npm run typecheck`, `test:unit`    |
| SPEC-0011-PLAN-0001-CHK-0003 | 리뷰 댓글이 필수 검사를 바꾸지 않고, 전체 브라우저 검사가 돈다 | 실제 PR                     | GitHub         | PR 뒤         | `gh run list`, `gh run view`, `gh workflow run`     |
| SPEC-0011-PLAN-0001-CHK-0004 | 문서 형식과 링크가 맞다                                        | `docs/`                     | 로컬, CI       | PR 전         | `npm run validate:docs`, `validate-cross-links.mjs` |

##### Evidence Plan

발행 PR과 Dependabot PR의 조건은 계약 테스트와 테스트 목록으로 확인합니다. 실제 PR에서의 동작은 다음 발행과 다음 의존성 PR에서 볼 수 있습니다.
브라우저 검사는 PR의 CI 수동 실행으로 확인하며 로컬에서 되풀이하지 않습니다.

#### Promotion Map

##### Durable Owners

| Meaning                         | Owner                                                                      | Verification            |
| ------------------------------- | -------------------------------------------------------------------------- | ----------------------- |
| 단계별 검사 배치와 재실행 조건  | [WS-QUA-0002](../../00.workspace/04.quality/0002-quality.md)               | `npm run validate:docs` |
| PR 전에 실행하는 문서 이력 검사 | [WS-QUA-0001](../../00.workspace/04.quality/0001-validation.md)            | `npm run validate:docs` |
| 병합 직전의 리뷰 기록 확인      | [WS-PRC-0006](../../00.workspace/03.process/0006-git-workflow.md)          | `npm run validate:docs` |
| 등급별 리뷰 기록과 그 자리      | [GDE-0003](../../05.operations/01.guides/0003-code-review-and-pr-guide.md) | `npm run validate:docs` |

##### Consumer Updates

`README.md`, `tests/README.md`, `.github/pull_request_template.md`를 함께 고칩니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

`WU-0001`, `WU-0002`, `WU-0003`, `WU-0004` 순서로 진행합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0011](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
