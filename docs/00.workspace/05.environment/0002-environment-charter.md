---
title: "실행 환경 정책"
version: "2.6.0"
type: "governance/workspace-environment-spec"
status: "active"
owner: "devops-engineer"
updated: "2027-01-03"
artifact_id: "WS-ENV-0002"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# 실행 환경 정책

## 문서 개요

### 목적과 독자

블로그 사이트의 로컬 개발, QA, CI가 쓰는 도구 기준과 환경 변경의 승인 경계를 정한다.
운영자, `devops-engineer`, 그리고 로컬과 CI에서 검증을 실행하는 에이전트를 독자로 한다.

### 책임과 적용 범위

적용 범위는 저장소 루트의 사이트 패키지, `scripts/`의 생성·검증기,
`.github/workflows/`의 CI다. 에이전트 실행 권한은 [승인 정책](../04.quality/0003-approval.md)이 소유한다.
이 정책의 소유자는 `devops-engineer`이며 도구 정합성과 예외 검토를 맡는다.

## 내용 계약

### 입력과 전제

- 실행 기준의 원천은 `.nvmrc`, 루트 `package.json`과 `package-lock.json`, `.npmrc`,
  `.github/workflows/`다.
- Node 기준, 패키지 스크립트, workflow가 바뀌면 이 표와 설정 파일, CI를 같은 변경에서 함께 검토한다.

### 본문과 규칙

#### 지원 OS 및 툴체인 매트릭스

| Rule ID | Condition                           | Requirement                                                  | Enforcement                                                              | Evidence                     |
| ------- | ----------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------ | ---------------------------- |
| ENV-1   | 별도 실행 위치가 명시되지 않은 명령 | 저장소 루트를 사용한다.                                      | 루트 `package.json`의 스크립트 경로                                      | 실행한 명령의 작업 디렉터리  |
| ENV-2   | DEV, QA, CI의 Node                  | `.nvmrc`의 판본을 사용한다(필수).                            | `.nvmrc`, `package.json#engines.node`, `.nvmrc`를 읽는 CI의 `setup-node` | `node --version` 출력        |
| ENV-3   | 해당 작업의 승인이 없을 때          | 의존성 설치·업그레이드, 배포, 원격 변경을 하지 않는다(금지). | [승인 정책](../04.quality/0003-approval.md)                              | 소유 Task나 PR의 승인 기록   |
| ENV-4   | 공유 문서, 스크립트, workflow       | 개인별 절대 경로를 하드코딩하지 않는다(금지).                | 코드 검토                                                                | PR diff                      |
| ENV-5   | CI 실행                             | GitHub 호스트 러너만 사용한다(필수).                         | workflow의 `runs-on`, `test:workflows`                                   | workflow 정의와 실행 기록    |
| ENV-6   | 비밀값                              | GitHub Environment나 추적되지 않는 로컬 파일에만 둔다(필수). | `.gitignore`, 코드 검토                                                  | `gh secret list`의 이름 목록 |

| 구성 요소       | 기준                                                                                                | 기준 원천과 강제 수단                                                        |
| :-------------- | :-------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------- |
| Node.js         | `26` (`.nvmrc`)                                                                                     | `package.json#engines.node`, `tests/contracts/runtime-pins.contract.test.ts` |
| Python          | 쓰지 않는다. 쓰게 되면 lint와 포맷은 Ruff, 타입 검사는 ty만 쓴다                                    | 코드 검토                                                                    |
| 패키지 관리자   | lockfile을 쓰는 `npm` 11, CI는 `npm ci`                                                             | `package.json#packageManager`, `package-lock.json`                           |
| ECMAScript      | `ES2025`                                                                                            | `tsconfig.json`의 `target`과 `lib`, `.oxlintrc.json`의 `env`                 |
| 프레임워크      | Next.js `16.x`, TypeScript `7.1.x`                                                                  | `package.json`, `tsconfig.json`, `next.config.ts`                            |
| 단위 테스트     | Vitest `5.x`                                                                                        | `package.json`, `vitest.config.ts`                                           |
| 브라우저 테스트 | Playwright `1.x` lockfile 고정판                                                                    | `package-lock.json`, `playwright.config.ts`                                  |
| lint와 포맷     | Oxlint `1.x` (`@buenhyden/design-system/eslint-plugin`), `hy-ds-guard`, `hy-ds-css`, Oxfmt `0.85.0` | `.oxlintrc.json`, `.oxfmtrc.json`, `package.json`                            |
| 디자인 시스템   | GitHub Packages `@buenhyden/design-system` 3.19.2, `@buenhyden/design-tokens` 3.19.2                | `package.json`, `package-lock.json`, `.npmrc`, `src/app/design-system.txt`   |
| CI 실행 환경    | GitHub 호스트 러너(`ubuntu-latest`)                                                                 | `.github/workflows/*.yml`의 `runs-on`                                        |

Node, ECMAScript 판본의 숫자는 고정 파일과 이 표에만 적는다. 판본을 올릴 때는 `.nvmrc`,
`package.json#engines.node`(Node), `tsconfig.json`과
`.oxlintrc.json`(ECMAScript)를 이 표와 한 변경에서 고친다. 서로 어긋나면
`npm run test:contracts`가 실패한다.

Python 파일을 처음 추가하는 변경은 `.python-version`과 `pyproject.toml`을 함께 넣고, 커밋 훅과 CI에
`ruff check`, `ruff format --check`, `ty check`를 연결한다. Black, isort, Flake8, Pylint, mypy, Pyright는
쓰지 않는다.

#### AI Agent 샌드박스 및 권한 경계

지원 공급자는 Claude, Codex, Antigravity 세 가지다([구조 정책](../03.process/0005-architecture.md)).
본 저장소는 4계층 AI Agent 샌드박스와 3대 런타임 폴더(`.workspace-tmp/`, `.workspace-memory/`, `.workspace-sessions/`)를
Node 26 ESM 네이티브 코드와 공급자 설정으로 함께 강제한다(`workspace-profile.yaml` `2027.01.23`):

1. **파일시스템 경계(Filesystem Boundary)**: 쓰기 대상은 활성 `.worktrees/<id>`와 승인된 런타임 하위 경로로 제한하며, 워크스페이스 루트 외부(`..`, `~`, 시스템 경로), `.git/config`, 금지 에이전트 표면(`.agent/`, `.gemini/`, `GEMINI.md` 등) 및 심볼릭 링크·NTFS 정션 탈출을 `scripts/lib/runtime/agent-hook-runtime/path-policy.mjs`와 `workspace-layout.mjs`에서 차단한다. 모든 Linked Worktree는 `git rev-parse --git-common-dir` 리졸버로 최상위 공통 루트의 단일 `.workspace-memory/`와 `.workspace-sessions/`를 공유한다.
2. **네트워크 · 환경변수(`Secret-Blind`) · 프로세스 격리**: 실 시크릿 파일(`.env*`, `.env.example` 제외)과 개인키·자격증명 경로는 `PreToolUse`와 `.claude/settings.json` `deny`로 읽기·노출을 차단하고, `.env.example`로 Secret-Blind 스키마만 공개한다. `.codex/config.toml`은 `sandbox_mode = "workspace-write"` 및 `network_access = false`를 고정한다.
3. **주문형 샌드박스 도구화(`Sandbox-as-a-Tool`)**: 비신뢰 스크립트나 격리 실행이 필요할 때 `scripts/ops/sandbox-runner.mjs`가 민감 환경변수를 제거한 화이트리스트 환경(`SANDBOX_SECRET_BLIND=1`), 비인가 네트워크 유출 명령 차단(`allowlist-only`), `.workspace-tmp/<session-id>/` 임시 격리 및 종료 시 자동 삭제, OS 격리 백엔드 감지(Linux `bwrap` / Windows 스코프 프로세스)를 적용한다.
4. **샌드박스 셀프 테스트(`sandbox:check`) 및 비신뢰 입력 오염 격리(Taint Isolation)**: `npm run sandbox:check`(`scripts/validation/validate-sandbox.mjs`)가 4계층 양성·음성 경계를 `verify:fast`와 야간 배치에서 자동 검증한다. 발행 PR 본문이나 외부 데이터 등 비신뢰 입력을 검토할 때는 읽기 전용 Role(`publication-reviewer`, `public-boundary-guard`, `content-package-auditor`)로 권한을 제한하고 쓰기·푸시·하네스 수정을 금지한다. 훅 장애 정책은 `PreToolUse` 보안·샌드박스 `fail-closed`, `PostToolUse` 포맷·관측 `fail-safe-with-stop-gate`로 분리한다(`.agents/config/harness-routing.json`).

읽기 전용 Role은 Claude에서 `Read`, `Glob`, `Grep` 도구만 노출한다. Codex 하위 에이전트는 부모 세션의
권한을 물려받으므로 읽기 전용 검토는 읽기 전용 부모 세션에서 시작한다. Antigravity는 `.agents/hooks.json`과
`.agents/agents/`를 발견하고 `scripts/ops/antigravity-hook.mjs`로 공용 훅 코어에 연결하지만, 훅 호출에
역할 식별자를 전달하지 않으므로 경로 제한 쓰기 역할도 읽기 전용 투영으로 생성된다
([Harness Policy](../../../.agents/governance/harness.md#supported-surfaces)).
역할 이름이나 생성된 manifest는 실제 쓰기 거절의 증거가 아니다. 경계를 확인했으면 실제 공급자, 버전,
도구, 결과를 소유 Task에 기록하고, 확인하지 않은 범위(전체 파일 시스템, 네트워크, Hook 강제)로 넓히지
않는다.

에이전트는 공급자 CLI를 병렬 작업자로 띄우지 않으며 모델 작업은 현재 세션의 하위 에이전트로 위임한다
([Agent Operation Policy](../../../.agents/governance/agent-operation.md)).

#### 러너 및 시크릿 경계

모든 workflow는 GitHub 호스트 러너에서 실행한다. self-hosted 러너는 쓰지 않는다. 외부 기여자의 PR은
읽기 전용 token으로 실행되며 비밀값을 받지 않는다. 배포 작업만 `github-pages` Environment를 쓰며,
빌드 단계는 repository secret을 쓰지 않는다. 디자인 시스템 설치에만 실행마다 발급되는 읽기 전용 `github.token`을 `NODE_AUTH_TOKEN`으로 넘긴다. 로컬 개발에 필요한 선택값은
추적되지 않는 파일(예: `.env.local`)에 두고 커밋하지 않는다.

비밀값의 생성, 교체, 폐기는 운영자가 하며 그 절차는 [Git 및 저장소 거버넌스 정책](../03.process/0004-git.md)이 소유한다.

#### 미지원·미관측 경계

로컬 PASS는 호스트 CI 결과나 Pages 배포 상태를 증명하지 않는다. Windows와 Linux의 파일 처리 차이로
결과가 다를 수 있으므로 각 환경의 실패를 따로 기록한다. 필수 도구가 없으면 실패를 기록하고 의존성을
바꿔 우회하지 않는다. 축소한 검사의 결과를 전체 검사 성공으로 보고하지 않는다.

## 적용과 확인

### 적용 방법

1. 작업 전 `node --version`이 `.nvmrc`와 맞는지 확인한다.
2. 환경 변경, 의존성 설치, workflow 변경은 승인을 받은 뒤 구성 요소 표와 설정 파일, CI를 함께 갱신한다.
3. 변경한 영역의 검사만 선택하고 명령, 종료 코드, 미실행 사유를 기록한다.

### 확인 기준

구성 요소 표의 '기준 원천과 강제 수단' 열이 각 기준을 강제하는 설정 파일을 이름으로 지정한다.
검사 순서는 [WS-QUA-0001](../04.quality/0001-validation.md)이 소유한다.

```bash
node --version
npm run sandbox:check
npm run test:workflows
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

- `requires`: [승인 정책](../04.quality/0003-approval.md) — 설치·환경 변경·비밀값 승인 경계.
- `requires`: [품질 정책](../04.quality/0002-quality.md) — 검증 경계와 CI 검사 배치.
- `requires`: [검증 Runbook](../04.quality/0001-validation.md) — 정합성 확인 순서와 명령.
- `requires`: [Git 정책](../03.process/0004-git.md#github-governance) — 호스트 러너와 원격 경계.
- `related`: [멀티 공급자 에이전트 런타임 아키텍처](../02.architecture/01.descriptions/0002-agent-runtime-and-hooks.md) — Claude·Codex·Antigravity 투영과 훅 전송 구조.
- `related`: [Git·티어드 CI·릴리스 배포 아키텍처](../02.architecture/01.descriptions/0004-git-ci-and-release-delivery.md) — 호스트 러너 기반 CI·Pages 실행 구조.

### 외부 근거

- [About GitHub-hosted runners](https://docs.github.com/en/actions/using-github-hosted-runners/about-github-hosted-runners)
- [Managing environments for deployment](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-deployments/managing-environments-for-deployment)
