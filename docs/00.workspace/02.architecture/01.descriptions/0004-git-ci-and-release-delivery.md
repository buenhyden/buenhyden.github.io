---
title: "축약 GitFlow·계층화 CI·릴리스 배포 아키텍처"
version: "1.1.5"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2027-01-02"
artifact_id: "WS-AD-0004"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# 축약 GitFlow·계층화 CI·릴리스 배포 아키텍처

## 문서 개요

### 목적과 독자

이 기술서는 로컬 워크트리에서 프로덕션 GitHub Pages와 버전 태그된 GitHub Release까지 변경을 전달하는 `I`(Enforcement and Delivery) 계층 아키텍처를 설명합니다: 실무 축약형 GitFlow 브랜치 전략, Husky 로컬 훅, 경로 라우팅 기반 계층화 CI, 브랜치 보호, 단일 빌드 Pages 배포, Release Please. Git·CI·릴리스 워크플로를 다루는 유지보수자, `devops-engineer`, `devops-implementer`, `architect`, 에이전트가 읽습니다.

### 책임과 적용 범위

이 문서는 로컬 Git 훅(`.husky/`), CI/CD 워크플로(`.github/workflows/`), 트리아지·검증 라우팅(`scripts/lib/git/pr-review-triage.mjs`)의 구조 관점을 소유합니다. 규범적 브랜치·릴리스 규칙은 [Git 및 저장소 거버넌스 정책](../../03.process/0004-git.md)에, 게이트 선택은 [품질 및 검증 정책](../../04.quality/0002-quality.md)에, 승인 경계는 [승인 정책](../../04.quality/0003-approval.md)에, 호스트 러너·시크릿 제약은 [환경 정책](../../05.environment/0002-environment-charter.md)에 유지합니다. 이 구조는 `REQ-0006-NFR-0003`에 응답합니다.

## 내용 계약

### 입력과 전제

- 브랜치 역할, Classic Branch Protection 설정, Release Please 규칙은 [Git 및 저장소 거버넌스 정책](../../03.process/0004-git.md)에 있습니다.
- 비중복 단계별 책임은 [품질 정책 — CI Gate Placement](../../04.quality/0002-quality.md#ci-gate-placement)에 있습니다.
- 워크플로 불변식은 `npm run test:workflows`로 검증합니다.

### 본문과 규칙

#### 이해관계자와 관심사

| 이해관계자           | 주요 관심사                                                                              | 강제 / 전달 표면                                                       |
| :------------------- | :--------------------------------------------------------------------------------------- | :--------------------------------------------------------------------- |
| 저장소 운영자        | `dev` 빠른 피드백, `main` 전 완전한 내보내기·E2E 증명, 결정론적 배포, 안전한 릴리스      | 브랜치 보호, `ci.yml`, `pages-build-deploy.yml`, `release.yml`         |
| `devops-implementer` | 비중복 CI 티어, SHA 핀 고정 외부 액션, 무-시크릿 빌드, 계약 테스트로 보호되는 YAML       | `.github/workflows/*.yml`, `.github/scripts/validate-pages-workflow.*` |
| 개발자 및 에이전트   | 크로스플랫폼 로컬 훅, 정확한 커밋·이력 출처, 명확한 실패 귀속                            | `.husky/*`, `commitlint.config.ts`, `pr-review-triage.mjs`             |
| 공개 블로그 방문자   | 깨지지 않는 정적 HTML·자산, 검증된 `ko`/`en` 격리, 라이브 출력 내 초안·비공개 데이터 0건 | `verify:export`, `test:e2e`, 아티팩트 SHA-256 감사, 배포 후 스모크     |

#### 제어 평면 및 시스템 경계

변경은 실무 축약형 GitFlow(**개발은 `feature/*`, 통합은 `dev`, 배포는 `main`**)를 따라 흐르며, 프로덕션 직행 예외는 `hotfix/*`와 `publication/*`에 엄격히 한정되고 병합 후 `dev`로 역동기화합니다.

핵심 신뢰 및 실행 경계:

- **GitHub 호스트 러너 전용**: 모든 워크플로는 `ubuntu-latest`에서 최소 권한 `permissions`와 전체 40자리 SHA로 핀 고정된 액션만으로 실행합니다.
- **무-시크릿 빌드 경계**: 포크나 외부 액터의 PR은 읽기 전용 토큰과 시크릿 없이 실행되며, `github-pages` 환경은 Pages 배포 잡에만 바인딩합니다. 패키지 설치에는 실행마다 발급되는 읽기 전용 `github.token`(`NODE_AUTH_TOKEN`)만 사용합니다.
- **병합 커밋 이력 보존**: `dev`(`ci`, `strict: true`)와 `main`(`validate`, `ci`, `strict: false`)의 Classic Branch Protection은 squash/rebase를 끄고 삭제·강제 푸시를 금지해 커밋 종속 Task 인용(`<commit>:<path>`)의 유효성을 유지합니다.

#### 구성 요소와 인터페이스

| 구성 요소                                               | 트리거 / 범위                                         | 고유 책임                                                                                                                                                                                                                       |
| :------------------------------------------------------ | :---------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `.husky/pre-commit`                                     | 로컬 커밋(`install-husky.mjs` 기반 `npm run prepare`) | Staged 위생 검사: 전역 시크릿 훅, Oxfmt 검사, staged Oxlint, staged 수명주기·메타데이터 개정 감사                                                                                                                               |
| `.husky/commit-msg`                                     | 로컬 커밋                                             | `commitlint.config.ts`와 `scripts/lib/git/commit-message-contract.mjs` 기반 Conventional Commit 검증(`<=75`자)                                                                                                                  |
| `.husky/pre-merge-commit` 및 `pre-push`                 | 로컬 병합 / 푸시                                      | 병합 위생, 전역 시크릿 훅 체인, 로컬 `main`/`dev` 직접 푸시 차단                                                                                                                                                                |
| `scripts/lib/git/pr-review-triage.mjs`                  | `ci.yml` `changes` 잡                                 | 변경 경로를 CI 티어로 분류, Diff 크기(`XS–XL`)와 최소 위험 등급 산출, `publication/*` 경로 강제                                                                                                                                 |
| `.github/workflows/ci.yml`                              | PR 생성·갱신(메타데이터 편집 포함)                    | 공통 게이트(`changes` + `commit_and_boundary` + `security_and_lint` SHA-256 핀 스캐너), 영향 티어 잡(`code`[`test:coverage` + 80% diff 커버리지], `content_contracts`, `documents`, `release_verification`), `ci` 집계 잡 실행  |
| `.github/workflows/nightly-security-and-regression.yml` | 매일 스케줄(`0 18 * * *` UTC) / 수동 실행             | `security_audit`(`check-security-advisories.mjs --run` 0일 `high`/`critical` 게이트, 전체 저장소 `gitleaks`, `zizmor`, `actionlint`) 및 `governance_and_regression`(경계, 문서, 계약, 워크플로 계약, 라이브 HTTP 200 점검) 실행 |
| `.github/workflows/validate-pages-contract.yml`         | `main` 대상 PR                                        | 워크플로 및 Pages 배포 계약 무결성을 검증하는 필수 `validate` 상태 체크 제공                                                                                                                                                    |
| `.github/workflows/labeler.yml`                         | PR                                                    | `pr-review-triage.mjs` 고위험 경로와 동기화된 브랜치·경로 위험 라벨 부여                                                                                                                                                        |
| `.github/workflows/pages-build-deploy.yml`              | 사이트 영향 `main` 푸시 / 수동 실행                   | 단일 `npm run build`(자동 `prebuild`) → `verify:export`, 아티팩트 경계·SHA-256 감사, Pages 배포, 라이브 스모크                                                                                                                  |
| `.github/workflows/release.yml`                         | `main` 푸시 / `main` 수동 실행                        | Release Please: `dev` 대상 버전 + `CHANGELOG.md` PR 생성·갱신, 버전이 `main`에 도달하면 태그 및 GitHub Release 생성                                                                                                             |
| `.github/workflows/design-system-release.yml`           | 디자인 시스템 업데이트 인입                           | 저장소 거버넌스 내에서 1차 디자인 시스템 패키지 점검 조율                                                                                                                                                                       |

#### 실행·수명주기 관점

1. **로컬 개발**: 최신 `dev`에서 `feature/<slug>` 브랜치를 생성해 Husky 훅을 통과하는 원자적 Conventional Commit을 만들고 `dev`로 PR을 엽니다.
2. **통합(`PR -> dev`)**: `ci.yml`이 Fast Integration Tier 중 영향받는 잡(`code`, `content_contracts`, `documents`)만 실행합니다. Dependabot PR은 사이트 영향 시 `release_verification`을 추가 실행하며, Release Please 버전 전용 PR은 공통 게이트와 `documents`만 실행합니다.
3. **승격(`dev -> main`)**: 운영자가 `git log --no-merges origin/dev..origin/main`이 비어 있음을 확인하고 Release/Promotion Tier(`release_verification` 단일 빌드 + `verify:export` + Playwright E2E WCAG AA, 수명주기 범위 검사, `validate`)를 통과시킨 뒤 `--merge --match-head-commit <sha>`로 승인·병합합니다.
4. **프로덕션 직행(`hotfix/*`, `publication/*` -> `main`)**: 영향받는 모든 티어와 `validate`를 실행한 뒤(`publication/*`은 허용 경로가 이야기 장면을 바꿀 수 없으므로 `@story-matrix` 브라우저 테스트 제외), `chore/*` PR로 `dev`에 역동기화합니다.
5. **프로덕션 배포 및 릴리스**: 사이트에 영향을 주는 `main` 푸시는 진행 중 배포를 취소하지 않고 `pages-build-deploy.yml`을 실행하며, `release.yml`은 `main`의 미태그 버전에 태그와 GitHub Release를 생성하거나 `dev` 대상 다음 버전 PR을 갱신합니다.

검사 실패 또는 미승인 PR은 병합하지 않습니다. `main`은 배포와 릴리스를 각각 독립 실행하며, 릴리스가 여는 버전 PR은 `dev`를 향합니다.

<!-- DIAGRAM:START id="branch-and-release-flow" type="process"
mermaid:
flowchart LR
  feature["Feature PR<br/>feature/* to dev"] ==> integration["Integration checks<br/>ci"]
  integration -.->|FAIL| feature
  integration ==> dev["dev<br/>integration branch"]
  dev ==> promotion["Promotion PR<br/>dev to main"]
  promotion ==> checks["Release checks<br/>ci, validate"]
  direct["Direct PR<br/>hotfix/*, publication/*"] ==> checks
  direct -.->|SYNC BACK| dev
  checks ==> main["main<br/>operator merge"]
  main ==> deploy["Pages deploy<br/>build, audit, live check"]
  main ==> release["Release<br/>tag or version PR"]
-->

![Feature work passes the integration checks into dev and is promoted to main; hotfix and publication branches go to main directly and are synced back to dev; main deploys the site and cuts the release](../03.diagrams/branch-and-release-flow.svg)

<!-- DIAGRAM:END -->

다이어그램 검토 메모: `WS-PRC-0004`, `WS-QUA-0002`, `.husky/*`, `.github/workflows/{ci,pages-build-deploy,release,validate-pages-contract}.yml`과 대조 확인했습니다.

#### 품질 속성 및 제약

- **중복 게이트 실행 0건**: 각 검사는 하나의 주 담당 단계를 가집니다(예: `dev -> main` 승격 시 `code`와 `content_contracts`를 반복하지 않으며, `pages-build-deploy.yml`은 린트·단위·E2E를 반복하지 않습니다).
- **계약 테스트로 보호되는 트리아지·워크플로 일치**: `npm run test:workflows`가 Pages 배포를 유발하는 모든 추적 파일이 `ci.yml`의 `release_verification`도 함께 선택하는지 검증하며(버전 전용 Release Please PR 예외), 단위 테스트가 `.github/labeler.yml`과 `pr-review-triage.mjs`의 일치를 검증합니다.
- **단일 빌드 결정론**: `npm run build`는 `prebuild`(`build:media`, `validate:config-contracts`, `generate:seo-search`)와 `postbuild`(`set-export-html-lang.mjs`)를 1회 실행하며, `pages-build-deploy.yml`은 배포 직전 정확한 아티팩트 SHA-256을 감사합니다.
- **묵시적 병합 우회 금지**: `skipped`, `neutral`, `cancelled`, `pending` 상태의 필수 검사는 통과가 아닙니다. 검사 통과 후 PR 본문을 고쳐 `ci.yml`을 재실행하지 않도록 PR 리뷰 증거는 댓글에 기록합니다.

## 적용과 확인

### 적용 방법

`.husky/*`, `.github/workflows/*.yml`, `scripts/lib/git/pr-review-triage.mjs`, 또는 브랜치 보호 규칙을 수정하기 전에 이 아키텍처를 확인합니다. 트리아지 라우팅, 라벨러 규칙, 워크플로 계약, `WS-QUA-0002`는 항상 하나의 변경에서 함께 동기화합니다.

### 확인 기준

```bash
npm run test:workflows
npm run test:unit -- tests/unit/pr-review-triage.unit.test.ts
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

- `requires`: [Git 및 저장소 거버넌스 정책](../../03.process/0004-git.md) — 브랜치 역할, 보호 표, 로컬 Git·PR·릴리스 절차, Release Please 계약 소유.
- `requires`: [품질 및 검증 정책](../../04.quality/0002-quality.md) — CI 게이트 배치와 위험 기반 검사 선택 소유.
- `requires`: [승인 및 보호 작업 정책](../../04.quality/0003-approval.md) — 병합·릴리스·배포·보호 상태 승인 소유.
- `requires`: [환경 정책](../../05.environment/0002-environment-charter.md) — Node·런타임 핀, 호스트 러너, 시크릿 경계 소유.
- `designs`: [이중 인입 레인 및 비중복 계층화 CI 결정](../02.decisions/0003-dual-lane-intake-and-tiered-ci.md) — GitFlow 단계 간 CI 중복 제거 근거 기록.
- `designs`: [승인된 커밋 기준 배포 결정](../02.decisions/0004-deployment-from-the-approved-commit.md) — 이전 아티팩트 재사용 금지 근거 기록.
- `related`: [워크스페이스 제어 평면 및 저장소 토폴로지 아키텍처](0001-workspace-control-plane.md) — 6계층 모델 내 `I` 계층 위치.

### 외부 근거

- [Release Please](https://github.com/googleapis/release-please/blob/main/README.md) — 업스트림 버전 PR 및 태그 자동화 동작.
- [Security hardening for GitHub Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions) — SHA 핀 고정과 최소 권한 워크플로 토큰 기준.
