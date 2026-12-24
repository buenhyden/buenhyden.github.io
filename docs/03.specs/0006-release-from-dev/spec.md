---
title: "dev에서 시작하는 릴리스"
version: "1.0.1"
type: "sdlc/spec"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0006"
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request on 2026-12-24: A 방식의 SPEC-0006 초안(Spec, Plan, Task)을 최신 dev에서 만든 새 feature/* 브랜치에 작성; approved by the operator on 2026-12-24"
---

# dev에서 시작하는 릴리스

## 문서 개요

### 목적과 독자

버전 변경을 `dev`에서 만들고 `dev -> main` 승격 한 번으로 배포와 릴리스를 끝내는 변경의 동작 계약과
수용 기준입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

릴리스 workflow와 그 계약 테스트, `main`의 최신 상태 요구(`strict`), 릴리스 흐름을 설명하는 문서가
대상입니다. 버전 번호 규칙, 태그 이름, `CHANGELOG.md` 형식, Pages 배포, `dev`의 보호 규칙은 바꾸지 않습니다.
`hotfix/*`와 `publication/*`이 `main`으로 바로 가는 경로도 그대로입니다.

## 내용 계약

### 입력과 전제

- 지금은 Release Please가 `main` push에서만 돌고 `main`에 릴리스 PR을 엽니다. 그래서 버전 변경이 `main`에 먼저 생기고, 릴리스 PR 병합이 사이트를 한 번 더 배포합니다.
- `main`은 최신 상태인 브랜치만 받습니다(`strict: true`). 승격의 병합 커밋이 `main`에만 있어 다음 승격 전에 `main -> dev` 동기화 PR이 필요합니다.
- 릴리스 토큰은 `production` 환경에 있고 `main`에서 도는 workflow만 쓸 수 있습니다.
- Release Please는 `target-branch`로 지정한 브랜치에 릴리스 PR을 열고, 그 브랜치에 병합된 릴리스 PR의 병합 커밋에 태그를 답니다. 태그가 없는 병합된 릴리스 PR이 있으면 새 PR을 열지 않습니다.

### 본문과 규칙

#### Overview

Persistence: flow-forward-with-history. 오래 남을 의미는 완료 전에 현재 소유 문서로 옮깁니다.

##### Goal

일반 릴리스에서 변경이 `feature/* -> dev -> main` 한 방향으로만 흐르게 합니다. 브랜치 역할과 릴리스 규칙은
[WS-PRC-0004](../../00.workspace/03.process/0004-git.md)가 소유합니다.

#### Behavior Contract

##### Inputs and Outputs

- 릴리스 workflow는 `main`에서만 돌고 `dev`를 대상으로 삼습니다. 시작 조건은 `main` push와 `main`에서의 수동 실행입니다.
- 승격 전에 수동 실행하면 마지막 릴리스 뒤 `dev`에 쌓인 변경으로 릴리스 PR을 `dev`에 열거나 갱신합니다.
- 릴리스 PR을 `dev`에 병합하면 버전과 `CHANGELOG.md`만 바뀝니다. 태그와 GitHub Release는 아직 생기지 않습니다.
- 승격 PR이 `main`에 병합되면 사이트가 한 번 배포되고, 같은 push에서 그 버전의 태그와 GitHub Release가 생깁니다. 태그는 `dev`의 릴리스 PR 병합 커밋을 가리키며, 이 커밋은 승격으로 `main`에 들어 있습니다.
- 릴리스 생성은 `main`에 있는 버전의 태그가 아직 없을 때만 실행합니다.
- `main`은 뒤처진 브랜치의 병합도 받습니다(`strict: false`). 필수 검사 `ci`와 `validate`는 그대로입니다.

##### Failure Behavior

- 릴리스 PR이 `dev`에는 있고 `main`에는 없을 때 다른 변경이 `main`에 들어오면 릴리스를 만들지 않습니다. 배포되지 않은 버전에는 태그가 생기지 않습니다.
- 릴리스 생성이 실패하면 배포된 사이트는 그대로이고, workflow를 다시 실행해 만듭니다. 태그가 생긴 뒤 버전 PR의 라벨 변경만 실패하면 다음 버전 PR이 열리지 않으므로, 작업 절차에 따라 라벨을 고치고 다시 실행합니다.
- 릴리스 PR 없이 승격하면 사이트만 배포되고, 그 변경은 다음 릴리스 PR에 들어갑니다.
- `strict`를 끄면 PR 검사 뒤 `main`이 바뀌어도 병합할 수 있습니다. 그래서 승격 직전에 `main`에만 있는 내용 커밋이 없는지 확인하고, 있으면 `dev`에 먼저 동기화합니다. `hotfix/*`와 `publication/*`은 병합 전에 `main`으로 최신화하고 검사를 다시 통과시킵니다.
- `hotfix/*`와 `publication/*`은 `main`에 바로 들어가므로 지금처럼 `dev`에 동기화해야 합니다. 이 변경은 다음 릴리스 PR에서 버전에 들어갑니다.

#### Acceptance Criteria

##### Criteria

| Criterion         | Outcome                                                                                                                       | Required |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------- |
| SPEC-0006-AC-0001 | 릴리스 PR이 `dev`에 열리고, 승격 한 번으로 배포와 태그, GitHub Release가 한 번씩 생기며, 태그가 가리키는 커밋이 `main`에 있다 | yes      |
| SPEC-0006-AC-0002 | `main`의 버전에 이미 태그가 있으면 릴리스를 만들지 않아, 승격 전 버전에는 태그가 생기지 않는다                                | yes      |
| SPEC-0006-AC-0003 | `main -> dev` 동기화 PR 없이 이어진 두 번의 승격이 필수 검사를 통과하고 병합된다                                              | yes      |
| SPEC-0006-AC-0004 | 릴리스 토큰은 `main`에서 도는 workflow만 쓰며, 계약 테스트가 시작 조건, 환경, 대상 브랜치, 릴리스 조건을 지킨다               | yes      |
| SPEC-0006-AC-0005 | Git, 품질, 승인 정책과 작업 절차, 배포 Runbook이 새 흐름과 예외를 설명하고 옛 설명이 남지 않는다                              | yes      |

##### Verification Strategy

| Check ID           | Guarantee                                                   | Input                           | Trust Boundary | Required When | Evidence                                                         |
| ------------------ | ----------------------------------------------------------- | ------------------------------- | -------------- | ------------- | ---------------------------------------------------------------- |
| SPEC-0006-CHK-0001 | workflow의 시작 조건, 환경, 대상, 릴리스 조건이 계약과 같다 | `.github/workflows/release.yml` | 로컬, CI       | PR 전         | `npm run test:workflows`                                         |
| SPEC-0006-CHK-0002 | 실제 릴리스가 한 번의 승격으로 끝난다                       | GitHub 실행 기록, 태그          | GitHub         | 첫 릴리스 뒤  | `gh run list`, `gh release view`, `git merge-base --is-ancestor` |
| SPEC-0006-CHK-0003 | 보호 규칙이 정책의 표와 같다                                | `main` 보호 규칙                | GitHub         | 설정 변경 뒤  | 읽기 전용 `gh api` 조회                                          |
| SPEC-0006-CHK-0004 | 문서 형식과 링크가 맞다                                     | `docs/`                         | 로컬, CI       | PR 전         | `npm run validate:docs`, `validate-cross-links.mjs`              |

## 적용과 확인

### 적용 방법

[Plan](plan.md)의 작업 단위로 구현하고 결과는 [Task](01.tasks/tsk-0001-release-from-dev.md)에 기록합니다.

### 확인 기준

필수 기준마다 Task에 `PASS` 증거가 있어야 합니다. `AC-0001`과 `AC-0003`은 실제 릴리스와 승격을 거쳐야
확인할 수 있습니다. 수용은 운영자가 결정합니다.

## 관계와 출처

### 관련 문서

- `requires`: [WS-PRC-0004](../../00.workspace/03.process/0004-git.md) — 브랜치 역할, 보호 규칙, 릴리스 태그
- `requires`: [WS-QUA-0003](../../00.workspace/04.quality/0003-approval.md) — 병합, 릴리스, 보호 설정의 승인 경계

### 외부 근거

- [release-please](https://github.com/googleapis/release-please) — `src/manifest.ts`에서 대상 브랜치별 릴리스 PR 조회와 태그 생성 동작을 2026-12-24에 확인했습니다.
- [release-please-action](https://github.com/googleapis/release-please-action) — `target-branch`와 `skip-github-release` 입력을 저장소가 고정한 커밋에서 확인했습니다.
