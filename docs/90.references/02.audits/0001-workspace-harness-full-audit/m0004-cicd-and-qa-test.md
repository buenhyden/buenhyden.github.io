---
title: "CI/CD 및 QA & TEST 심층 감사 (CI/CD #1~#6, QA #1~#4)"
version: "0.2.0"
type: "reference/audit"
status: "draft"
owner: "devops-implementer"
updated: "2027-01-01"
artifact_id: "AUD-0001-m0004"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
---

# CI/CD 및 QA & TEST 심층 감사 (CI/CD #1~#6, QA #1~#4)

## 문서 개요

### 목적과 독자

CI/CD 6개 항목(AI-Native CI/CD, QA·TEST·스크립트 통일, Commit 거버넌스, 계층별 실행/Affected DAG, 중복 실행 방지, 속도·비용·보안 고도화)과 QA & TEST 4개 항목(테스트 커버리지 전략, 중복 실행 방지, 5대 시점 차등 최적화, 도메인 특화 QA 고도화)을 `buenhyden.github.io` 실제 워크플로와 테스트 스위트에 대조해 감사한 증거입니다. 독자는 운영자, `devops-implementer`, `devops-engineer`, `qa-engineer`입니다.

### 책임과 적용 범위

대상은 `.github/workflows/*.yml`, `.github/scripts/*`, `.github/dependabot.yml`, `.husky/*`, `scripts/lib/git/pr-review-triage.mjs`, `vitest.config.ts`, `playwright.config.ts`, `tests/**`, `package.json`입니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `feat/windows-portability-and-policy-sync` (`7940313`).
- 유지 필수 자산: `pages-build-deploy.yml`(자급자족 정적 빌드·아카이브 SHA-256 감사·라이브 스모크), `validate-pages-contract.yml`, Playwright+Axe WCAG AA E2E, `pr-review-triage.mjs` 4갈래 티어드 분류기.

### 본문과 규칙

#### Subject

CI/CD #1~#6 및 QA & TEST #1~#4의 현황, 보안·커버리지·야간 배치 결손 및 Node 26 ESM / Vitest / GitHub Actions 최적화 과제.

#### Read Coverage

- 읽은 파일: `.github/workflows/{ci.yml,pages-build-deploy.yml,release.yml,labeler.yml,validate-pages-contract.yml}`, `.github/scripts/{validate-pages-workflow.mjs,validate-pages-workflow.test.mjs}`, `.github/dependabot.yml`, `scripts/lib/git/pr-review-triage.mjs`, `vitest.config.ts`, `package.json`, `docs/00.workspace/04.quality/{0001-validation.md,0002-quality.md}`.
- 미관측 한계: 신규 추가 예정인 `gitleaks`/`zizmor`/`actionlint` 및 야간 크론 워크플로의 GitHub Actions 호스트 실행은 구현 후 PR CI에서 실관측합니다.

#### Findings

##### Evidence

| Finding ID | Requirement                                             | Evidence                                                                                                                                                                                                                                                                                                                                                                                                      | Classification     | Action                                                                                                                                                                                                                  | Owner                | Acceptance                                                                    |
| ---------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------- |
| CI-01      | CI/CD #1 AI-Native CI/CD 아키텍처                       | `ci.yml`이 문서 프로필·교차 링크·에이전트 임포트·수명주기 범위 검증을 수행하나, 보안 정적 분석(`gitleaks`, `zizmor`, `actionlint`), 하네스 매니페스트 드리프트 검사, 프롬프트·스킬·모델 버전 회귀 Eval 게이트가 부재                                                                                                                                                                                          | Partial            | `ci.yml`에 40자리 SHA 고정·무시크릿 `security_and_lint` 잡(`gitleaks`, `zizmor`, `actionlint`) 추가 및 0토큰 하네스 계약 검증 편입                                                                                      | `devops-implementer` | PR CI `security_and_lint` 및 `ci` 집계 잡 PASS                                |
| CI-02      | CI/CD #2, #3 QA·TEST·스크립트·Commit 거버넌스           | `.husky/commit-msg` 및 `ci.yml` `commit_and_boundary`가 Conventional Commits(`<=75`자)와 공개 경계·Oxfmt를 강제함. 단, 에이전트용 단일 초고속 검증 스크립트 `npm run verify:fast`와 `npm run test:coverage`가 `package.json`에 없음                                                                                                                                                                           | Partial            | `package.json`에 `verify:fast` 및 `test:coverage` 추가, `0001-validation.md`·`0002-quality.md` 동기화                                                                                                                   | `devops-implementer` | `npm run verify:fast` 및 `npm run test:coverage` PASS                         |
| CI-03      | CI/CD #4, #5 계층별 실행·Affected DAG 및 중복 실행 방지 | `pr-review-triage.mjs` + `ci.yml`이 `docs_gov`/`app_code`/`content_config`/`workflows`/`site`/`pins`로 4갈래 티어드 실행하고 `pages-build-deploy.yml`이 `paths-ignore`로 중복 빌드·린트·E2E를 방지함. `cancel-in-progress: true`도 `ci.yml:29`에 설정됨. 단, `validate-pages-workflow.test.mjs:327`이 `ci.yml`의 액션을 `actions/*`로만 제한해 `gitleaks`/`zizmor`/`actionlint` 추가 시 계약 테스트 정렬 필요 | Strong / Minor Gap | `pages-build-deploy.yml`은 `actions/*` 전용을 유지하고, `ci.yml` 및 신규 야간 워크플로는 40자리 SHA 고정 전수 검증으로 `validate-pages-workflow.test.mjs` 갱신                                                          | `devops-implementer` | `npm run test:workflows` PASS                                                 |
| CI-04      | CI/CD #6 보안·야간 크론·비용 고도화                     | 야간/주간 정기 보안·회귀 배치 워크플로가 부재해 의존성 `high`/`critical` 취약점(0일 즉시 대응 대상)과 라이브 사이트 장기 회귀를 자동 감시하지 못함                                                                                                                                                                                                                                                            | Gap                | `.github/workflows/nightly-security-and-regression.yml` 신설(`permissions: {}`, 40자리 SHA 고정, `npm audit` `high`/`critical` 0일 즉시 실패 게이트, 전체 `gitleaks`/`zizmor`/`actionlint`, 문서·계약·라이브 헬스 체크) | `devops-implementer` | 야간 워크플로 계약 테스트 및 수동/PR 검증 PASS                                |
| QA-01      | QA #1 테스트 커버리지 전략 조사·반영                    | `vitest.config.ts`에 `test.coverage` 설정이 없고 `@vitest/coverage-v8` 패키지가 미설치. PR 변경 라인(Diff) 커버리지 게이트가 부재                                                                                                                                                                                                                                                                             | Gap                | `@vitest/coverage-v8` 설치, `vitest.config.ts` v8 커버리지(`text`, `json`, `json-summary`) 구성, `scripts/audit/check-diff-coverage.mjs`(변경 실행 라인 80% 게이트 + 단위 테스트) 구축 및 `ci.yml` `code` 잡 연동       | `qa-engineer`        | `npm run test:coverage`, `diff-coverage.unit.test.ts` 및 PR CI `code` 잡 PASS |
| QA-02      | QA #2, #3 중복 실행 방지 및 5대 시점 차등 최적화        | 로컬 `commit`(Husky staged Oxfmt/Oxlint/수명주기·리비전), 로컬 `push`(글로벌 훅+보호 브랜치 차단), 원격 `PR`(Fast Integration Tier), `Main 병합 전`(Release Tier+E2E+WCAG AA) 4대 시점은 비중복으로 정립되었으나 5번째 시점인 **야간 배치(Nightly Cron)**가 누락됨                                                                                                                                            | Partial            | 야간 배치 워크플로 추가로 5대 시점 체계를 완성하고 `0002-quality.md` 매트릭스에 5대 시점 및 Diff 커버리지 반영                                                                                                          | `qa-engineer`        | `0002-quality.md` 최신화 및 야간 워크플로 검증 PASS                           |
| QA-03      | QA #4 도메인 특화 QA·저소음 출력·플레이키 격리          | 정적 내보내기 감사(`verify:export`), 코퍼스 계약(`test:contracts`), Playwright+Axe WCAG AA(`test:e2e`)는 성숙함. 단, 테스트 실패 시 저소음 요약 옵션 기본화, 플레이키 격리 정책, 야간 회귀/레드티밍 평가 스위트 연동이 보완 대상                                                                                                                                                                              | Partial            | `verify:fast`에 저소음 리포터 적용 및 `0002-quality.md`에 플레이키 격리·2단계 Eval(PR 0토큰 결정론적 / 야간 회귀) 기준 명문화                                                                                           | `qa-engineer`        | `npm run test:unit`, `test:integration`, `test:contracts` PASS                |

- 근거 시점: 2027-01-01, 브랜치 `feat/windows-portability-and-policy-sync` (`7940313`).

##### Conflicts and Gaps

1. **`validate-pages-workflow.test.mjs`의 `ci.yml` 액션 허용 범위**: `pages-build-deploy.yml`의 엄격한 `actions/*` 제한은 유지하되, `ci.yml`은 40자리 SHA로 고정된 검증된 보안 액션(`gitleaks/gitleaks-action`, `zizmorcore/zizmor-action`, `raven-actions/actionlint`)을 허용하도록 명시적 허용 목록과 40자리 SHA 검증을 적용해야 합니다.
2. **커버리지 도구 미설치**: `vitest ^5.0.5` 환경에 호환되는 `@vitest/coverage-v8`를 설치하고 `BASE_SHA` 기반 PR Diff 커버리지 게이트를 `ci.yml` `code` 잡에 연결해야 합니다(`BASE_SHA` 사용 횟수 테스트 동기화 포함).
3. **`zizmor-action` 권한 경계**: `zizmorcore/zizmor-action` 기본값은 SARIF 업로드(`security-events: write`)를 시도하므로 반드시 `advanced-security: false`, `annotations: true`, `online-audits: false`로 설정해 무시크릿·읽기 전용 `contents: read` 포크 안전성을 지켜야 합니다.

#### Actions

##### Owners

- `devops-implementer`: `CI-01`, `CI-02`, `CI-03`, `CI-04`.
- `qa-engineer`: `QA-01`, `QA-02`, `QA-03`.

##### Acceptance Conditions

- `feat/ci-security-coverage-and-nightly` PR에서 `gitleaks`, `zizmor`, `actionlint`, PR Diff Coverage, `test:workflows`, `test:unit`, `test:integration`, `ci` 집계 잡이 모두 실제 GitHub Actions에서 PASS해야 합니다.

## 적용과 확인

### 적용 방법

`feat/ci-security-coverage-and-nightly` 브랜치에서 `CI-01`~`CI-04` 및 `QA-01`~`QA-03`을 Node 26 ESM + Vitest + GitHub Actions 네이티브로 구현하고 `dev` 대상 PR CI로 실관측 검증합니다.

### 확인 기준

```bash
npm run verify:fast
npm run test:coverage
npm run test:workflows
```

## 관계와 출처

### 관련 문서

- `requires`: [AUD-0001 묶음 안내](./README.md) — 감사 묶음 구조.
- `related`: [품질 정책](../../../00.workspace/04.quality/0002-quality.md) — 5대 시점 CI 게이트 배치와 커버리지 기준.
- `related`: [Git·티어드 CI·릴리스 배포 아키텍처](../../../00.workspace/02.architecture/01.descriptions/0004-git-ci-and-release-delivery.md) — CI/CD 토폴로지 기준선.

### 외부 근거

- [Vitest Coverage Guide](https://vitest.dev/guide/coverage) — `@vitest/coverage-v8` 및 `json-summary` 리포터 구성.
- [zizmor GitHub Action](https://docs.zizmor.sh/integrations/#github-actions) — `advanced-security: false` 읽기 전용 워크플로 감사 옵션.
- [Gitleaks Action](https://github.com/gitleaks/gitleaks-action) — 시크릿 누출 CI 정적 스캔.
- [actionlint](https://github.com/rhysd/actionlint) — GitHub Actions YAML 구문·표현식 정적 분석.
