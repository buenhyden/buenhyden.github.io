---
title: "검증 Runbook"
version: "2.9.0"
type: "governance/workspace-quality-standard"
status: "active"
owner: "devops-engineer"
updated: "2027-01-01"
artifact_id: "WS-QUA-0001"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# 검증 Runbook

## 문서 개요

### 목적과 독자

사이트, 콘텐츠, 문서, 스크립트 변경을 완료로 보고하기 전에 사용한다. 변경 표면에 맞는 최소
검사를 고르고, 여러 영역을 묶는 composed gate는 위험이 요구할 때만 고른다.
독자는 저장소 루트에서 검증을 실행하는 운영자, `devops-engineer`, 에이전트다.

### 책임과 적용 범위

저장소 루트에서 실행하는 로컬 검사가 대상이다. 검사는 읽기 중심이며 생성물은 등록된 writer만 쓴다.
어떤 검사를 언제 요구하는지는 [품질 정책](0002-quality.md)이 소유하고, 이 문서는 명령과 순서를 소유한다.
배포와 원격 변경은 범위가 아니다.

## 내용 계약

### 입력과 전제

Authority:

- 실행 위치는 저장소 루트다. 기존 사용자 변경을 보존한다. 이 문서는 명령 실행이나 설치의 승인이 아니다.
- 런타임은 [환경 정책](../05.environment/0002-environment-charter.md), `.nvmrc`, 루트 `package.json`을 따른다.
- 의존성은 `npm ci`로 설치되어 있어야 한다. 브라우저 검사는 Playwright 브라우저가 설치되어 있어야 한다.

Environment:

- `feature/*` 개발 중에는 변경 표면에 해당하는 빠른 단위·계약·문서 검사만 로컬에서 실행한다.
- `test:e2e`와 `quality:gate`는 production build와 브라우저 검사를 포함해 오래 걸린다.
  통합 이후 `dev -> main` 승격 PR, `hotfix/* -> main` PR, 또는 UI·라우트·릴리스 위험이 요구할 때만 선택하고, 선택 이유와 실제 결과를 기록한다.
- 단계별 비중복 CI 배치는 [품질 정책](0002-quality.md#ci-gate-placement)이 소유한다.
- 검사 출력은 항상 비밀을 가리지 않으므로 진단을 공유하기 전에 출력 범위를 확인한다.

### 본문과 규칙

#### 품질 속성과 위험 등급

##### Unverified Conditions

로컬 PASS는 호스트 CI, Pages 배포, 실제 사이트 상태, 공급자의 native Hook 시행과 Skill 로딩을 증명하지
않는다([품질 정책](0002-quality.md#evidence-rules), [환경 정책](../05.environment/0002-environment-charter.md#미지원미관측-경계)).
관찰한 명령, 종료 코드, 실행하지 않은 이유를 소유 Task나 PR에 남기며, 확인하지 못한 항목은 제한으로 기록한다.

#### 단계별 검증 매트릭스

1. 시작 상태와 런타임을 확인한다. Node 판본이 `.nvmrc`와 다르면 환경 정책에 따라 맞춘다.

   ```bash
   git status --short
   node --version
   cat .nvmrc
   ```

2. 변경한 관심사에 맞는 검사만 실행한다. 실패하면 고친 뒤 같은 검사를 다시 실행한다.

   | 관심사                    | 검사 명령                                                                                                                                                                                                                                                        |
   | :------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | 에이전트 쾌속 사전 검증   | `npm run verify:fast` (`format:check`, `lint`, `typecheck`, `validate:boundary`, 빠른 단위 테스트 `--reporter=dot`)                                                                                                                                              |
   | TypeScript·React·DS 코드  | `npm run lint` (`oxlint`, `hy-ds-guard --platform web`, `hy-ds-css ... --check`), `npm run typecheck`, `npm run test:coverage` (단위+통합+스킬 1회 커버리지), `node scripts/audit/check-diff-coverage.mjs --base <40자리-SHA>`                                   |
   | 디자인 시스템 CSS 목록    | `npm run ds:css` (`src/app/design-system.txt` 재생성 후 `npm run lint`로 동기화 확인)                                                                                                                                                                            |
   | 콘텐츠·분류·구조·코퍼스   | `npm run validate:config-contracts`, `npm run test:contracts`                                                                                                                                                                                                    |
   | 초안 차단·저장소 경계     | `npm run validate:config-contracts`, `npm run validate:boundary`                                                                                                                                                                                                 |
   | Pages workflow 계약       | `npm run test:workflows`                                                                                                                                                                                                                                         |
   | 미디어·정적 SEO/검색 생성 | `npm run prebuild` (`build:media`, `validate:config-contracts`, `generate:seo-search`)                                                                                                                                                                           |
   | 정적 빌드·내보내기 감사   | `npm run build`, `npm run verify:export`                                                                                                                                                                                                                         |
   | 정적 내보내기 E2E·WCAG AA | `npm run test:e2e`                                                                                                                                                                                                                                               |
   | 문서 프로필               | `npm run validate:docs` (`node scripts/validation/validate-document-profiles.mjs --check`)                                                                                                                                                                       |
   | 문서 링크                 | `node scripts/validation/validate-cross-links.mjs`                                                                                                                                                                                                               |
   | 문서 색인                 | `node scripts/validation/validate-document-index-parity.mjs --<종류>-directory <폴더>` (`requirement`, `architecture-description`, `adr`, `spec`, `operations`)                                                                                                  |
   | 수명주기와 판본           | `node scripts/validation/audit-lifecycle-transitions.mjs --staged`, `node scripts/validation/audit-metadata-revision.mjs`. Spec 패키지를 바꾼 브랜치는 푸시 전에 `node scripts/validation/audit-lifecycle-transitions.mjs --range "$(git rev-parse origin/dev)"` |
   | Spec 패키지               | `node scripts/validation/audit-package-coherence.mjs --check`                                                                                                                                                                                                    |
   | 에이전트·공급자 연결      | `node scripts/validation/validate-agent-imports.mjs`                                                                                                                                                                                                             |

   `--range`는 커밋마다의 상태 이동과 이미 커밋한 증거 행을 본다. CI가 PR에서 같은 검사를 하며, 푸시한 이력은 고칠 수 없으므로 먼저 실행한다.

3. 콘텐츠나 공개 표면이 바뀌면 `validate:config-contracts`,
   `validate:boundary`, `test:contracts`를 함께 실행한다. 발행 PR은 이 세 검사가 기본이다.
   실패하면 병합을 멈추고 소유자에게 넘긴다.
4. 생성물(`src/generated/image-manifest.json`, `src/generated/story-manifest.json`, `public/search-index.{ko,en}.json`, 정적 RSS·사이트맵)만 단독 갱신할 때는 `npm run prebuild`를, `src/app/design-system.txt`는 `npm run ds:css`를 실행한다. 정적 빌드를 함께 수행할 때는 `npm run build`가 `prebuild`를 1회 자동 실행하므로 중복 호출 없이 `npm run build` → `npm run verify:export`로 고정점을 확인한다. 생성 결과를 손으로 고치지 않는다.
5. 위험이 요구하면 composed 검사를 고른다. 실패한 단계와 로그를 기록한다.

   | 검사                    | 포함 내용                                                                                                                                                                                        |
   | :---------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `npm run verify:export` | `./out/` `.nojekyll`, `404.html`, 실제 이미지 크기, 내부 링크, KO/EN 검색·RSS 격리, JSON-LD, 경계 감사                                                                                           |
   | `npm run test:e2e`      | `./out/` Playwright 병렬 반응형(`375/768/1440px`)·기능·피드·404·`@axe-core/playwright` WCAG AA 검증                                                                                              |
   | `npm run quality:gate`  | `lint`, `format:check`, `typecheck`, `validate:boundary`, `validate:config-contracts`, `test:unit`, `test:integration`, `test:contracts`, `test:workflows`, `build`, `verify:export`, `test:e2e` |

6. 포맷과 Git diff를 확인한다. `git diff --check`는 Oxfmt가 보지 않는 파일의 공백과 충돌 표시를 본다.

   ```bash
   npm run format:check
   git diff --check
   git diff --cached --check
   ```

의존성 감사:

의존성 조사가 필요하면 `node scripts/audit/check-security-advisories.mjs --run`(또는 `npm run audit:deps`)을
실행한다. 현재 lockfile만 감사하며 설치나 자동 수정을 하지 않는다. `high`/`critical`(또는 CVSS `>= 7.0`)
취약점은 즉시 실패(0일 우회 업데이트 필요, `automerge: false`)로 보고하고, `low`/`moderate`는 일반 쿨다운
권고로 출력한다. 종료 코드와 심각도별 건수를 기록하며, 명령이 실행되었다는 사실을 취약점이 없다는 PASS로
읽지 않는다.

#### 실패 처리 및 예외 기준

##### Stop Conditions

- 필수 검사가 실패하거나 실행되지 않았으면 완료로 보고하지 않는다.
- 공개 경계 검사가 실패하면 그 변경을 병합하지 않는다.
- 설치, 설정 변경, 비밀 접근이 필요하면 멈추고 승인 경로를 따른다.

##### Next Owner

사이트 코드는 `frontend-implementer`, CI와 빌드는 `devops-implementer`, 콘텐츠와 공개 경계는 발행 검토
역할, 문서는 `doc-governor`가 다음 소유자다. 실패 명령, 종료 코드, 재검사 조건을 함께 넘긴다.

##### Recovery or Forward Repair

실패한 검사는 원인을 고친 뒤 같은 명령으로 다시 확인한다. 테스트를 건너뛰거나 기대값을 낮춰
통과시키지 않는다. 병합된 결함은 검토된 revert나 후속 수정으로 고친다.

## 적용과 확인

### 적용 방법

변경 표면을 [단계별 검증 매트릭스](#단계별-검증-매트릭스)의 관심사 표와 맞추고, 필요한 최소 검사를 실행한 뒤 실제 명령과 결과를 기록한다.

### 확인 기준

선택한 검사의 종료 코드 `0`, 포맷과 공백 검사의 통과, 실행하지 않은 검사의 이유가 기록되어 있어야 한다.

## 관계와 출처

### 관련 문서

- `requires`: [품질 정책](0002-quality.md) — 위험별 검사 선택, 리뷰 등급, CI 검사 배치, 증거 규칙.
- `requires`: [승인 정책](0003-approval.md) — 설치, 병합, 배포, 보호 행위의 승인 경계.
- `requires`: [환경 정책](../05.environment/0002-environment-charter.md) — Node·도구 판본과 미관측 경계.
- `related`: [Git 및 저장소 거버넌스 정책](../03.process/0004-git.md) — 커밋 전후 Git·PR·릴리스 절차.
- `related`: [Git·티어드 CI·릴리스 배포 아키텍처](../02.architecture/01.descriptions/0004-git-ci-and-release-delivery.md) — CI 단계별 검증 구조.

### 외부 근거

- [Playwright test retries](https://playwright.dev/docs/test-retries)
- [npm audit](https://docs.npmjs.com/cli/commands/npm-audit)
