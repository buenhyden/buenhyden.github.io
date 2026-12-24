---
title: "dev에서 시작하는 릴리스 계획"
version: "1.0.2"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0006-PLAN-0001"
parent_ids: ["SPEC-0006"]
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request on 2026-12-24: A 방식의 SPEC-0006 초안(Spec, Plan, Task)을 최신 dev에서 만든 새 feature/* 브랜치에 작성; approved by the operator on 2026-12-24"
---

# dev에서 시작하는 릴리스 계획

## 문서 개요

### 목적과 독자

[SPEC-0006](spec.md)을 구현하고 확인하는 순서입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 `3dcda97bc1` 위에서 작업합니다. 이 계획은 어떤 행동도 승인하지 않습니다. 커밋, push, 병합, 릴리스와
`main` 보호 규칙 변경은 각각 운영자의 승인을 받습니다.

### 본문과 규칙

#### Overview

##### Constraints

- 새 Action, 토큰, secret은 추가하지 않습니다. `production` 환경의 브랜치 제한도 바꾸지 않습니다.
- 릴리스 PR은 자동으로 갱신되지 않습니다. 승격 전에 `main`에서 workflow를 한 번 수동 실행합니다. `dev` push에서 자동 실행하려면 토큰을 `dev`에도 열어야 하므로 택하지 않습니다.

#### Dependencies

##### Shared Resources

`main`과 `dev`의 보호 규칙, `production` 환경의 릴리스 토큰, Release Please의 PR 라벨을 함께 씁니다. `main`을
대상으로 열린 릴리스 PR이 없을 때 시작합니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                                | Depends On                  | Owner                                                       | Write Scope                                                                                    | Acceptance                                              | Checks                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------- |
| SPEC-0006-PLAN-0001-WU-0001 | 계약 테스트를 먼저 바꾸고, 릴리스 workflow가 `main`에서 돌며 `dev`를 대상으로 삼는다                   | none                        | [SPEC-0006-TSK-0001](01.tasks/tsk-0001-release-from-dev.md) | `.github/workflows/release.yml`, `.github/scripts/**`                                          | SPEC-0006-AC-0002, SPEC-0006-AC-0004                    | SPEC-0006-PLAN-0001-CHK-0001 |
| SPEC-0006-PLAN-0001-WU-0002 | 정책, 절차, Runbook이 새 흐름과 예외를 설명한다                                                        | SPEC-0006-PLAN-0001-WU-0001 | [SPEC-0006-TSK-0001](01.tasks/tsk-0001-release-from-dev.md) | `docs/00.workspace/**`, `docs/02.architecture/**`, `docs/03.specs/**`, `docs/05.operations/**` | SPEC-0006-AC-0005                                       | SPEC-0006-PLAN-0001-CHK-0004 |
| SPEC-0006-PLAN-0001-WU-0003 | 승격 뒤 `main` 보호 규칙의 `strict`를 끄고, Git 정책의 임시 문장을 지우고, 정책의 표와 맞는지 확인한다 | SPEC-0006-PLAN-0001-WU-0002 | [SPEC-0006-TSK-0001](01.tasks/tsk-0001-release-from-dev.md) | GitHub `main` 보호 규칙, `docs/00.workspace/**`                                                | SPEC-0006-AC-0003                                       | SPEC-0006-PLAN-0001-CHK-0003 |
| SPEC-0006-PLAN-0001-WU-0004 | 다음 실제 릴리스와 이어진 승격을 새 흐름으로 하고 결과를 기록한다                                      | SPEC-0006-PLAN-0001-WU-0003 | [SPEC-0006-TSK-0001](01.tasks/tsk-0001-release-from-dev.md) | `docs/03.specs/**`                                                                             | SPEC-0006-AC-0001, SPEC-0006-AC-0002, SPEC-0006-AC-0003 | SPEC-0006-PLAN-0001-CHK-0002 |

##### Dependency Edges

- `WU-0001`과 `WU-0002`는 한 PR로 `dev`에 넣고 승격합니다. workflow는 `main`에 들어간 뒤에야 새 방식으로 돕니다. 그 승격 때 `main`의 0.10.7에는 이미 태그가 있어 릴리스가 생기지 않습니다.
- `WU-0003`은 이 승격 뒤에 합니다. 먼저 끄면 옛 흐름의 동기화 누락을 막을 장치가 없습니다.
- `WU-0004`는 버전을 올리는 변경(`feat`, `fix`)이 `dev`에 있을 때 시작합니다.
- 되돌리기 전에, `dev`에 병합했지만 승격하지 않은 릴리스 PR이 있으면 먼저 승격해 태그를 만들거나 그 버전 변경도 함께 revert하고 그 PR의 `autorelease: pending` 라벨을 지웁니다. 옛 workflow는 `main`에 병합된 릴리스 PR만 찾으므로 그대로 두면 그 버전에 태그가 생기지 않습니다.
- 되돌릴 때는 workflow와 문서 커밋을 revert해 승격하고, `strict`를 다시 켜고, `dev`에 열린 릴리스 PR을 닫고, `main`을 `dev`에 한 번 동기화합니다. 이미 만든 태그와 릴리스는 지우지 않습니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                                   | Input                           | Trust Boundary | Required When | Evidence                                                         |
| ---------------------------- | ----------------------------------------------------------- | ------------------------------- | -------------- | ------------- | ---------------------------------------------------------------- |
| SPEC-0006-PLAN-0001-CHK-0001 | workflow의 시작 조건, 환경, 대상, 릴리스 조건이 계약과 같다 | `.github/workflows/release.yml` | 로컬, CI       | PR 전         | `npm run test:workflows`                                         |
| SPEC-0006-PLAN-0001-CHK-0002 | 실제 릴리스가 한 번의 승격으로 끝난다                       | GitHub 실행 기록, 태그          | GitHub         | 첫 릴리스 뒤  | `gh run list`, `gh release view`, `git merge-base --is-ancestor` |
| SPEC-0006-PLAN-0001-CHK-0003 | 보호 규칙이 정책의 표와 같다                                | `main` 보호 규칙                | GitHub         | 설정 변경 뒤  | 읽기 전용 `gh api` 조회                                          |
| SPEC-0006-PLAN-0001-CHK-0004 | 문서 형식과 링크가 맞다                                     | `docs/`                         | 로컬, CI       | PR 전         | `npm run validate:docs`, `validate-cross-links.mjs`              |

##### Evidence Plan

계약 테스트는 workflow를 고치기 전에 실패하는 것을 먼저 확인합니다. Release Please의 실제 동작은 로컬에서
재현할 수 없어 `WU-0004`의 첫 릴리스에서 확인합니다. `.github/`와 정책이 바뀌므로 High 등급 리뷰를 받습니다.

#### Promotion Map

##### Durable Owners

| Meaning                                                                                            | Owner                                                             | Verification            |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------- |
| 버전은 `dev`에서 올리고 승격이 릴리스를 만들며, 동기화는 `hotfix/*`와 `publication/*`에만 필요하다 | [WS-PRC-0004](../../00.workspace/03.process/0004-git.md)          | `npm run validate:docs` |
| 릴리스와 승격의 승인 시점                                                                          | [WS-QUA-0003](../../00.workspace/04.quality/0003-approval.md)     | `npm run validate:docs` |
| 승격 전 릴리스 PR 갱신과 `main` 확인 절차                                                          | [WS-PRC-0006](../../00.workspace/03.process/0006-git-workflow.md) | `npm run validate:docs` |

##### Consumer Updates

품질 정책의 CI 표, SDLC, 용어집, PROD-AD-0006의 배포 흐름, RUN-0003, `ci.yml`과 `release.yml`의 설명 주석을 함께
고칩니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

`WU-0001`부터 `WU-0004`까지 순서대로 진행합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0006](spec.md) — 상위 명세

### 외부 근거

Release Please의 동작 근거는 [SPEC-0006](spec.md)의 외부 근거에 있습니다.
