---
title: "Git 작업 Runbook"
version: "3.2.0"
type: "governance/workspace-process-policy"
status: "active"
owner: "devops-engineer"
updated: "2026-12-19"
artifact_id: "WS-PRC-0006"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# Git 작업 Runbook

## 문서 개요

### 목적과 독자

로컬 변경 검토, 승인된 커밋, 기능 브랜치의 PR 준비, 발행 PR 확인, 등록된 secret 설정에 사용한다.
원격 변경(병합, 릴리스, 보호 설정, secret)은 [Git 정책](0004-git.md#remote-boundary)과
[승인 정책](../04.quality/0003-approval.md)의 경계를 확인한 뒤 수행한다.

운영자, `devops-engineer`, 저장소 루트에서 Git 작업과 PR 확인을 수행하는 에이전트를 독자로 한다.

### 책임과 적용 범위

저장소 루트의 로컬 Git 작업과 PR 전후 확인 절차가 대상이다. 브랜치 역할, 병합 방식,
릴리스 태그는 [Git 정책](0004-git.md)이 소유하며 이 절차만으로 권한을 넓히지 않는다.

## 내용 계약

### 입력과 전제

Authority:

- 저장소 루트에서 실행한다. Node는 `.nvmrc`의 판본을 쓰며 실행 환경은
  [환경 정책](../05.environment/0002-environment-charter.md)이 소유한다.
- 커밋과 PR 범위, 선택된 검증이 정해져 있어야 한다. `main`·`dev` 직접 push, 강제 push,
  `gh pr merge --admin`은 어떤 경우에도 하지 않는다.
- 루트 의존성이 설치되어 있어야 한다(`npm ci`). `core.hooksPath`는 `.husky/_`이며
  새 체크아웃이나 worktree에서는 첫 커밋 전에 `npm run prepare`(`scripts/ops/install-husky.mjs`, Windows/POSIX 공용)를 실행한다.

Environment:

- hook은 `.husky/`의 `pre-commit`(staged 포맷·ESLint·문서 수명주기/판본), `commit-msg`(Commitlint), `pre-merge-commit`, `pre-push`(글로벌 훅 + 로컬 `main`/`dev` 직접 푸시 차단)가 소유한다.
- 설치 점검은 `git config --show-origin --get core.hooksPath`와 `.husky/_/pre-commit`의
  존재를 함께 확인한다. hook이 시작하지 못하면 우회하지 않고 환경을 복구한 뒤 다시 확인한다.
- 모든 workflow는 GitHub 호스트 러너에서 실행한다. CI 검사 배치는
  [품질 정책](../04.quality/0002-quality.md#ci-gate-placement)이 소유한다.

### 본문과 규칙

#### 규범 규칙 표

| Step | Action                                                                                                                                                                                       | Expected Result                                                                               | On Failure                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 1    | 로컬 검토와 커밋: Git 시작 상태와 diff를 확인한다.                                                                                                                                           | 현재 변경과 사용자 변경이 구분된다.                                                           | Stop Conditions에 따라 멈춘다.                    |
| 2    | 로컬 검토와 커밋: 한 논리 변경의 파일·hunk만 stage한다.                                                                                                                                      | staged diff가 그 변경만 담는다.                                                               | 다른 변경이 섞이면 해당 경로만 unstage한다.       |
| 3    | 로컬 검토와 커밋: staged diff와 공백 오류를 확인한다.                                                                                                                                        | `git diff --cached --check`가 깨끗하다.                                                       | 오류를 고친 뒤 다시 확인한다.                     |
| 4    | 로컬 검토와 커밋: WS-QUA-0001의 해당 검사를 실행한다.                                                                                                                                        | 비밀, 생성 잡음, 임시 파일이 staged diff에 없다.                                              | 검사가 실패하면 커밋하지 않는다.                  |
| 5    | 로컬 검토와 커밋: Conventional Commit 제목으로 커밋한다.                                                                                                                                     | hook을 통과한 커밋이 만들어진다.                                                              | hook이 실패하면 원인을 고친 뒤 다시 커밋한다.     |
| 6    | PR(통합): `feature/*` 브랜치를 push하고 `dev` 대상 PR을 연다.                                                                                                                                | Fast Integration Tier(`code`·`documents`·`content_contracts`)가 실행된다.                     | 실패한 작업의 로그를 보고 고친다.                 |
| 7    | PR(배포 승격): `dev -> main`(또는 `hotfix/* -> main`) PR을 열고 승인 뒤 merge commit으로 병합한다.                                                                                           | Release/Promotion Tier(정적 빌드·`verify:export`·Playwright E2E)와 필수 검사가 모두 성공이다. | 검사가 성공하지 않았으면 병합하지 않는다.         |
| 8    | 발행 PR·역병합: `publication/*`는 `content/**`·`public/images/content/**`·`config/taxonomy/**`만 변경하며 `main` 병합 후 `dev`와 동기화한다. `hotfix/*`도 `main` 병합 뒤 `dev`에 역병합한다. | `dev`가 `main`보다 뒤처지지 않으며 사이트 코드와 발행 변경이 섞이지 않는다.                   | 경로 위반 시 분리를 요청하고 중단한다.            |
| 9    | 브랜치 보호 규칙 확인: `gh api`로 `dev`와 `main`의 Classic Branch Protection 상태를 조회한다.                                                                                                | 원격 설정이 [Git 정책](0004-git.md#branch-protection-rules)의 표와 일치한다.                  | 불일치 시 임의 변경하지 않고 운영자에게 보고한다. |
| 10   | Secret 설정: 운영자가 대화형 터미널에서 `gh secret set`을 실행한다.                                                                                                                          | 값이 명령 인자·파일·기록에 남지 않는다.                                                       | 설정을 멈추고 운영자에게 넘긴다.                  |
| 11   | Secret 설정: `gh secret list`로 이름과 갱신 시각만 확인한다.                                                                                                                                 | 값은 다시 읽거나 출력하지 않는다.                                                             | 값이 노출되면 즉시 교체하고 사고로 기록한다.      |

#### 상태 전이 및 승인 절차

로컬 검토와 커밋:

1. Git 시작 상태와 diff를 확인한다.

   ```bash
   git status --short
   git diff --check
   git diff --stat
   ```

2. 한 논리 변경에 속한 파일·hunk만 stage한다.
3. staged diff와 공백 오류를 확인한다.

   ```bash
   git diff --cached
   git diff --cached --check
   ```

4. [WS-QUA-0001](../04.quality/0001-validation.md)의 해당 검사를 실행한다.
5. Conventional Commit 제목으로 커밋하고 hook을 우회하지 않는다. 포맷이나 lint가 실패하면
   해당 경로를 고치고 diff를 검토한 뒤 다시 stage한다.

   ```bash
   npx prettier --write <paths>
   npm run lint:fix
   git diff -- <paths>
   ```

PR과 병합("개발은 `feature/*`, 통합은 `dev`, 배포는 `main`"):

1. 일반 개발은 최신 `dev`에서 `feature/<slug>` 브랜치를 생성해 작업하고, `gh pr create --base dev`로 통합 PR을 연다.
2. `gh pr checks <n>`으로 Fast Integration Tier(`code`, `documents`, `content_contracts`) 통과를 확인하고 `gh pr merge <n> --merge --match-head-commit <sha> --delete-branch`로 `dev`에 병합한다.
3. 배포할 준비가 되면 `gh pr create --base main --head dev`로 승격 PR을 열어 Release/Promotion Tier(`prebuild`, `build`, `verify:export`, `test:e2e`, `documents` 범위 감사) 통과를 확인한다. (`dev`에서 이미 검증된 `code` 작업은 중복 실행하지 않는다.)
4. 긴급 운영 결함은 최신 `main`에서 `hotfix/<slug>` 브랜치를 분기해 `gh pr create --base main`으로 PR을 연다(이 경우 `dev`를 거치지 않으므로 `code`·`documents`·`release_verification` 전체가 실행된다). `main` 병합 후 반드시 `dev`에도 역병합해 동기화한다.
5. 승인 뒤 `gh pr merge <n> --merge --match-head-commit <sha>`로 병합하고, 로컬 완료 브랜치는 `git branch -d`로 정리하며 로컬 `main`과 `dev`를 `origin/main`·`origin/dev`와 동기화한다.

발행 PR 확인:

1. `gh pr diff <n> --name-only`로 변경 경로가 `content/**`, `public/images/content/**`, `config/taxonomy/**`뿐인지 확인한다.
2. CI의 콘텐츠·정적 내보내기·공개 경계 검사 결과를 확인하고, 발행 검토 역할의 결과를 PR에 남긴다.
3. 병합은 [승인 정책](../04.quality/0003-approval.md)이 정한 승인 뒤에만 하며, `main` 병합 뒤 `dev`를 최신 `main`과 동기화한다.

브랜치 보호 규칙 확인:

1. 원격 `dev`·`main` 보호 규칙과 Rulesets 부재를 읽기 전용 API로 확인한다.

   ```bash
   gh api repos/buenhyden/buenhyden.github.io/branches/dev/protection
   gh api repos/buenhyden/buenhyden.github.io/branches/main/protection
   gh api repos/buenhyden/buenhyden.github.io/rulesets
   ```

2. 반환된 JSON이 [Git 정책](0004-git.md#branch-protection-rules)의 `dev`/`main` 보호 표(`allow_deletions`, `allow_force_pushes`, `required_pull_request_reviews`, `required_conversation_resolution`, `required_status_checks`, `required_linear_history`, `enforce_admins`)와 일치하는지 확인한다.
3. 보호 규칙 변경이 필요하면 임의로 수정하지 않고 [승인 정책](../04.quality/0003-approval.md#approval-classes)의 Protected state 승인 절차에 따라 운영자에게 요청한다.

Secret 설정:

1. 운영자가 대화형 터미널에서 `gh secret set <NAME> --env <environment>`를 실행하고 프롬프트에 값을
   붙여 넣는다. 값을 명령 인자, 파일, 셸 기록, 문서, 커밋에 남기지 않는다.
2. 에이전트 세션의 `!` 입력으로 실행하지 않는다. 대화형 표준 입력이 없어 빈 값이 저장된다.
3. `gh secret list --env <environment>`로 이름과 갱신 시각만 확인한다.
4. secret을 쓰는 workflow를 다시 실행해 권한 오류가 없는지 확인하고 실행 ID를 기록한다.

#### 예외 처리 및 만료 규칙

Stop Conditions:

- hook이 의존성 부재나 포맷·lint 실패로 중단하면 우회하지 않고 원인을 고친다.
- 병합, 릴리스, 보호 설정 변경이 승인 경계 밖이면 진행하지 않는다.
- secret 값이 기록에 남을 수 있으면 설정을 멈추고 운영자에게 넘긴다.

Escalation and Recovery:

1. 커밋 전에는 관련 파일만 unstage·수정하며 사용자 작업을 버리지 않는다.
2. 병합 전에는 진행을 멈추고 검토용 브랜치를 보존한다.
3. 병합 후에는 검토된 revert나 후속 커밋을 사용한다. 공유 이력을 지우는 reset이나 강제 push는 하지 않는다.
4. 중단되면 운영자와 `devops-engineer`에게 실패 명령, 종료 코드, 필요한 승인, 재검사 조건을 전달한다.

## 적용과 확인

### 적용 방법

1. 작업 전 `git status --short`, `git diff --check`, `core.hooksPath`를 확인한다.
2. 한 논리 변경 단위로 stage하고 hook을 통과한 뒤 커밋한다.
3. PR과 병합은 [Git 정책](0004-git.md#remote-boundary)의 경계를 확인한 뒤 진행한다.

### 확인 기준

Git 공백 검사 종료 코드 `0`, stage와 커밋 범위의 일치, 선택된 검증의 성공을 확인한다.
릴리스 태그와 `CHANGELOG.md`는 Release Please가 만들며 이 절차에서 손으로 만들지 않는다.
필수 검사의 실패나 미실행은 기록하고 커밋 준비 완료로 보고하지 않는다.

## 관계와 출처

### 관련 문서

- `requires`: [Git 거버넌스](0004-git.md) — 브랜치 역할, 원격 경계, 병합 방식, 릴리스 태그.
- `requires`: [승인 정책](../04.quality/0003-approval.md) — 병합, 릴리스, secret의 승인 경계.
- `requires`: [검증 Runbook](../04.quality/0001-validation.md) — 커밋 전 검증 명령.

### 외부 근거

- [GitHub Actions GITHUB_TOKEN contract](https://docs.github.com/en/actions/concepts/security/github_token)
- [Using secrets in GitHub Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions)
