---
title: "품질 및 검증 정책"
version: "3.10.2"
type: "governance/workspace-quality-standard"
status: "active"
owner: "doc-governor"
updated: "2027-01-02"
artifact_id: "WS-QUA-0002"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# 품질 및 검증 정책

## 문서 개요

### 목적과 독자

이 정책은 저장소 내 변경에 어떤 검사가 필요한지, 각 검사가 어느 단계에서 실행되는지, 무엇을 유효한 검증 증거로 인정하는지를 결정합니다. 사이트를 변경하거나 발행 PR을 검토하거나 작업 완료를 보고하는 유지보수자와 에이전트가 읽습니다.

### 책임과 적용 범위

검사 선택 기준, 리뷰 등급, CI 게이트 배치, 증거 규칙을 소유합니다. 구체적인 로컬 검증 명령어와 실행 순서는 [검증 Runbook](0001-validation.md)이, 실행·병합·배포 승인 권한은 [승인 정책](0003-approval.md)이 소유합니다.

## 내용 계약

### 입력과 전제

변경된 경로 목록, 루트 `package.json` 스크립트, `.github/workflows/`, 그리고 `scripts/validation/`의 거버넌스 검증기가 기준 입력입니다.

### 본문과 규칙

#### 품질 속성과 위험 등급

##### Core Standards

- 모든 주장은 실제 저장소 상태, 설정된 런타임, 현재 커밋의 검증 증거와 일치해야 합니다.
- 공통 규칙은 한 곳에만 작성하며, 다른 파일은 소유 문서를 링크합니다.
- 경계에서 입력을 검증하고 실패는 명시적으로 드러내며, 비밀값은 로그나 커밋에 절대 남기지 않습니다.
- 동작 변경에는 가장 비용이 낮고 효과적인 계층(단위 → 통합 → 브라우저 E2E)에서 회귀 증거를 확보합니다.
- 생성 산출물(`src/generated/image-manifest.json`, `src/generated/story-manifest.json`, `src/app/design-system.txt`, 정적 RSS·사이트맵, `public/search-index.{ko,en}.json`)은 결정론적 고정점에 도달해야 하며, 검증 스크립트가 추적된 출력물을 임의로 수정해서는 안 됩니다.
- 포맷, 린트, 디자인 시스템 가드 규칙은 `.oxfmtrc.json`, `.oxlintrc.json`(`@buenhyden/design-system/eslint-plugin` 포함), `hy-ds-guard`, `hy-ds-css --check`가 소유하며 이 정책에서 중복 서술하지 않습니다.
- 공개 경계는 모든 빌드에서 유지되어야 하며, 초안·비공개 참조·비밀값·미발행 경로가 정적 내보내기에 포함되지 않아야 합니다.
- 사용자 화면에 영향을 주는 변경(리뉴얼 포함)은 브라우저에서 접근성, 반응형 레이아웃, 테마 전환을 확인합니다.
- Critical 및 High 리뷰 지적 사항은 완료 선언 전에 해소합니다.

###### Review Evidence Grades

변경에 필요한 리뷰 수준은 위험 등급을 따릅니다. `scripts/lib/git/pr-review-triage.mjs`가 PR Actions Summary에 최소 위험 등급(`Low`/`Medium`/`High`)과 비생성 Diff 크기(`XS`~`XL`)를 표시하며, 작성자는 `.github/pull_request_template.md`에서 등급을 확인하거나 상향합니다(포맷·린트는 자동화에 맡기고 사람과 에이전트 리뷰는 설계·로직·보안·유지보수성에 집중합니다). 영향이 불확실하면 더 높은 등급을 적용합니다.

| 위험 등급 | 적용 대상                                                                                            | 필수 리뷰                                                                                                         |
| :-------- | :--------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------- |
| Low       | 집중 검사가 영향을 충분히 덮는 문구·탐색·기록·테스트 변경                                            | 작성자 점검: 정확한 커밋에서 집중 검사를 통과시키고 실행 항목과 미실행 항목을 기록                                |
| Medium    | 집중 검사 범위를 넘어서는 사이트 코드·스크립트·검증기·런타임 어댑터의 동작 변경                      | 새 문맥의 읽기 전용 에이전트 독립 리뷰 1회(정확한 커밋과 기준 제공); 모든 지적 해소 또는 처분 기록                |
| High      | 권한·승인·거버넌스, 시크릿·토큰, CI 신뢰 경계, 파괴적 삭제, 공개 경계, 발행 PR, Criterion Acceptance | 운영자가 최종 Diff, 수용 기준, 최소 1건의 반례(counterexample)를 직접 검토; PR 댓글에 검토 커밋 기록, 병합이 승인 |

에이전트 리뷰는 사람 승인으로 기록할 수 없으며, 작성자 자가 점검은 독립 리뷰로 기록할 수 없습니다. 리뷰는 읽은 커밋에만 유효하며, 후속 수정은 해당 Diff에 대해 다시 검토합니다.

##### Selected Quality Scenarios

품질 시나리오는 원천 요구사항, 자극(stimulus), 실행 환경, 기대 응답, 측정 지표를 명시하고 이를 입증하는 검사를 연결합니다. 이 저장소의 대표 시나리오는 콜드 로드 페이지 성능, 키보드·스크린 리더 탐색, 라이트·다크 양 테마 색상 대비, 게시 글 이미지 자산 누락 시 동작입니다.

#### 단계별 검증 매트릭스

##### Pre-task Check

편집 전에 소유 단계·범위·Task를 파악하고, 저장소 상태·파일 소유권·보호 작업 경계를 확인하며, 수용 기준·부정 테스트 케이스·롤백 방안·필수 검사를 식별하고, 의존성과 런타임 판본을 추정하지 않고 직접 확인합니다.

###### Local verification preflight

정확한 명령어, 작업 디렉터리, 가용 도구를 기록합니다. 필수 도구가 없으면 해당 검사를 `NOT_RUN`으로 보고하고 독립 작업을 진행합니다. 차단된 검사는 `PASS`도 `FAIL`도 아닙니다. `test:e2e`와 `quality:gate`는 실행 시간이 길므로 실행 전에 선택 사유를 기록하며, 이를 우회하기 위해 조합 명령을 변형 호출하지 않습니다.

##### Risk-Based Gate Selection

| 변경 유형                                                                   | 최소 검증 증거                                                                                                                                               |
| :-------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 문서 전용                                                                   | 문서 프로필, 교차 링크, 문서 색인 일치, Oxfmt                                                                                                                |
| 에이전트 또는 공급자 거버넌스                                               | 에이전트 가져오기(`validate-agent-imports.mjs`), 문서 프로필, 집중 런타임 테스트                                                                             |
| 스크립트 또는 검증기                                                        | 실패 테스트 선작성, 집중 `test:unit` 또는 `test:integration`                                                                                                 |
| 사이트 코드 또는 리뉴얼                                                     | `lint`, `typecheck`, `test:unit`, `test:integration`, `build`, `verify:export` (UI 변경 시 `test:e2e` 추가)                                                  |
| 사이트 설정                                                                 | `validate:config-contracts`, `test:contracts`, `build`, `verify:export`                                                                                      |
| 발행 PR (`publication/*`)                                                   | `validate:config-contracts`, `validate:boundary`, `test:contracts`                                                                                           |
| 워크플로 또는 CI 변경                                                       | `test:workflows`, 최소 권한 검토, 시크릿 경계 확인                                                                                                           |
| 보안 민감 변경                                                              | 의존성 보안 감사, 신뢰 경계 검토, 독립 보안 리뷰                                                                                                             |
| 의존성 업데이트                                                             | `lint`, `typecheck`, `test:contracts`, `test:unit`, `build`, `verify:export` (프레임워크·렌더러 변경 시 `test:e2e` 추가)                                     |
| 1차 패키지 업데이트(`@buenhyden/design-system`, `@buenhyden/design-tokens`) | 의존성 업데이트 검사 + `test:e2e` + `GDE-0001` 패키지 점검 + 라이브 사이트 비교(최소 홈·아카이브·글 1편, 375px·1440px). Major 버전은 Spec이 지정한 검사 추가 |
| 긴급 수정                                                                   | 장애 재현, 가장 좁은 실패 검사의 통과 확인, 지연된 전체 게이트의 소유자와 일정 기록                                                                          |

`quality:gate`는 `lint`, `format:check`, `typecheck`, `validate:boundary`, `validate:config-contracts`, `test:unit`, `test:integration`, `test:contracts`, `test:workflows`, `build`, `verify:export`, `test:e2e`를 모두 묶습니다. 공통 계약 변경, 횡단 변경, 또는 릴리스 후보에만 선택하며 모든 변경마다 무차별 실행하지 않습니다.

##### Quality Boundaries

1. **사전(Pre-action)**: 공급자 Hook이 문맥을 로드하고 보호 작업 전에 편집·권한 경계를 강제합니다. Hook의 `allow` 판정은 승인 프롬프트나 운영자 승인을 우회하지 않으며 검증 증거가 아닙니다.
2. **변경 범위(Changed scope)**: 논리적 작업 단위 직후 변경 표면이 소유한 집중 검사를 실행합니다.
3. **통합(Integration)**: 병합 준비 전에 영향받는 범위가 요구하는 조합 게이트를 실행합니다.

##### Check Classification and Inventory

| 분류                               | 검사 항목                                                                                                                                                                                                                                                                              |
| :--------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 초고속 에이전트 프리플라이트       | `verify:fast` (`format:check`, `lint`, `typecheck`, `validate:boundary`, 빠른 단위 테스트 `--reporter=dot`)                                                                                                                                                                            |
| 정적 분석 및 워크플로 보안         | `lint` (`oxlint`, `hy-ds-guard`, `hy-ds-css --check`), `format:check`, `typecheck`, SHA-256 핀 검증 `gitleaks`, `zizmor --offline`, `actionlint` (`scripts/audit/run-security-scanners.mjs`)                                                                                           |
| 단위·통합·커버리지·워크플로 테스트 | `test:unit`, `test:integration`, `test:coverage` (`@vitest/coverage-v8`), `check-diff-coverage.mjs` (PR Diff 라인 커버리지 80%), `test:contracts`, `test:workflows`                                                                                                                    |
| 의존성 보안 권고 게이트            | `check-security-advisories.mjs --run` (`high`/`critical` 또는 CVSS `>= 7.0` 0일 즉시 실패·`automerge: false`; `low`/`moderate` 7/14일 쿨다운 유지)                                                                                                                                     |
| 콘텐츠·문구 및 공개 경계           | `validate:config-contracts`, `validate:boundary`                                                                                                                                                                                                                                       |
| 빌드 전 생성 산출물                | `prebuild` (`build:media`, `validate:config-contracts`, `generate:seo-search`), `ds:css` (`hy-ds-css src/app/design-system.txt src`)                                                                                                                                                   |
| 빌드 및 정적 내보내기 감사         | `build`, `verify:export` (`scripts/audit/verify-static-export.mjs`)                                                                                                                                                                                                                    |
| 브라우저 E2E                       | `test:e2e` (`./out/` 대상 `playwright test`)                                                                                                                                                                                                                                           |
| 거버넌스 문서 검증                 | `scripts/validation/validate-document-profiles.mjs`, `validate-cross-links.mjs`, `validate-document-index-parity.mjs`, `validate-document-diagrams.mjs`, `audit-lifecycle-transitions.mjs`, `audit-metadata-revision.mjs`, `audit-package-coherence.mjs`, `validate-agent-imports.mjs` |

##### CI Gate Placement

모든 QA·CI/CD 단계는 실무 축약형 GitFlow 모델(`feature/* -> dev -> main`, `hotfix/* -> main`, `publication/* -> main`)에 맞춰 고유 책임을 가지며 단계 간 **불필요한 중복 실행을 방지**합니다:

| 단계                                                     | 트리거 / 소유자                                                                                              | 실행 항목 (고유 책임)                                                                                                                                                                                                                                                                                                                                                              | 의도적으로 반복하지 않는 항목                                                                                   |
| :------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------- |
| Pre-commit                                               | `.husky/pre-commit` (`feature/*`, `hotfix/*`)                                                                | Staged 대상 초고속 위생 검사: 전역 시크릿 훅, Oxfmt 검사, staged Oxlint, staged 수명주기·메타데이터 개정 감사                                                                                                                                                                                                                                                                      | 전체 저장소 경계 스캔, `typecheck`, Vitest, Next.js 빌드, Playwright E2E                                        |
| Commit                                                   | `.husky/commit-msg`                                                                                          | 공통 Conventional Commit 계약 기반 Commitlint (`<=75`자)                                                                                                                                                                                                                                                                                                                           | 코드·테스트 실행                                                                                                |
| Pre-push                                                 | `.husky/pre-push`                                                                                            | 운영자 전역 훅 체인(시크릿 스캔) + 로컬 `main`/`dev` 직접 푸시 차단                                                                                                                                                                                                                                                                                                                | 저장소 QA는 PR CI에 위임                                                                                        |
| 모든 PR (공통 게이트)                                    | `ci.yml` (`changes` + `commit_and_boundary` + `security_and_lint`); 제목·기준 브랜치·본문 편집 시에도 재실행 | `pr-review-triage.mjs`(경로 라우팅, Diff 크기, 최소 위험 등급, `publication/*` 경로 가드), `validate:boundary`, `format:check`, PR 제목 Commitlint, 커밋 범위 검사(승격 PR 제외), `security_and_lint`(`gitleaks`, fork 안전 `zizmor`, `actionlint`)                                                                                                                                | 타 잡에서의 경계·포맷·시크릿·워크플로 린트 중복                                                                 |
| 통합 PR (`PR -> dev`)                                    | `ci.yml` (Fast Integration Tier)                                                                             | 영향 잡만 실행: `code`(`lint`, `typecheck`, 단일 패스 `test:coverage`[단위+통합+스킬 테스트], `check-diff-coverage.mjs` 80% PR Diff 라인 커버리지, `.github/**` 변경 시 `test:workflows`), `content_contracts`(`validate:config-contracts`, `test:contracts`; 런타임 핀 변경 포함), `documents`(프로필, 교차 링크, 5종 색인 일치, 패키지 일관성, 에이전트 가져오기, 수명주기 범위) | `next build`, `test:e2e`, Pages 배포, `validate-pages-contract.yml`, 별도 중복 `test:unit`/`test:integration`   |
| Dependabot PR (`-> dev`)                                 | `ci.yml`                                                                                                     | 통합 티어 영향 잡 + 사이트 영향 시 `release_verification`(작성자가 로컬 빌드를 하지 않기 때문)                                                                                                                                                                                                                                                                                     | Pages 배포, `validate-pages-contract.yml`                                                                       |
| 승격 PR (`dev -> main`)                                  | `ci.yml` (Release / Promotion Tier) + `validate-pages-contract.yml`                                          | 사이트·콘텐츠·빌드/검사 워크플로 변경 시 `release_verification`(단일 `npm run build`[자동 `prebuild`], `verify:export`, `@axe-core/playwright` WCAG AA 포함 `test:e2e`), `documents` 수명주기 범위 감사, `validate`                                                                                                                                                                | `dev`에서 이미 통과한 `code`·`content_contracts`; 문서·검증기·훅·단위 테스트만 바뀐 경우 `release_verification` |
| 프로덕션 직행 PR (`hotfix/*`, `publication/*` -> `main`) | `ci.yml` (Direct Production Tier) + `validate-pages-contract.yml`                                            | `dev`를 우회하므로 영향받는 모든 티어(`commit_and_boundary`, `code`, `content_contracts`, `documents`, `release_verification`) + `validate` 실행. `publication/*` PR은 이야기 페이지 장면을 바꿀 수 없으므로 `@story-matrix` 브라우저 테스트 생략                                                                                                                                  | 배포 후 실행되는 라이브 CDN 스모크, `code` 내 `test:workflows` 중복                                             |
| 버전 전용 PR (`dev` 대상 Release Please)                 | `ci.yml` (실제 파일 내용 기준: `package.json`과 락파일의 버전 필드만 변경)                                   | 공통 게이트 및 `documents`                                                                                                                                                                                                                                                                                                                                                         | `code`, `content_contracts`, `release_verification`(이전 버전 번호로 동일 트리가 이미 통과)                     |
| `main` 푸시 (프로덕션 배포)                              | `pages-build-deploy.yml`                                                                                     | 사이트 영향 푸시만 실행(`paths-ignore`로 문서·거버넌스·훅·검증기·테스트 전용 푸시 생략; `main` 수동 실행은 항상 배포): 단일 `npm run build`(자동 `prebuild`) → `verify:export`, 하드링크 차단·SHA-256 감사, GitHub Pages 배포, 라이브 `smoke_post_deploy`. 진행 중 배포는 취소하지 않음                                                                                            | `lint`, `typecheck`, Vitest, Playwright E2E, 문서 감사                                                          |
| 릴리스                                                   | `release.yml` (`push -> main` 또는 `main` 수동 실행)                                                         | `main`의 미태그 버전에 대한 태그·GitHub Release 생성; `dev` 대상 버전 업 및 `CHANGELOG.md` PR 생성                                                                                                                                                                                                                                                                                 | 빌드·테스트 중복 실행                                                                                           |
| 야간 배치 (정기 보안·회귀 크론)                          | `nightly-security-and-regression.yml` (매일 `0 18 * * *` UTC / 03:00 KST 또는 수동 `workflow_dispatch`)      | `security_audit`(`check-security-advisories.mjs --run` 0일 `high`/`critical` 실패 강제, 전체 저장소 `gitleaks`, `zizmor`, `actionlint`) 및 `governance_and_regression`(`validate:boundary`, `validate:docs`, 교차 링크, 다이어그램, 에이전트 가져오기, 메타데이터 경과 보고, `test:contracts`, `test:workflows`, 라이브 사이트 HTTP 200 상태 점검)                                 | 불필요한 Pages 재빌드 또는 재배포                                                                               |

어떤 경로가 어떤 잡을 실행할지는 `scripts/lib/git/pr-review-triage.mjs`가 소유하며, 그 단위 테스트가 경로별 기대 잡 목록을 검증합니다. 분류기가 알지 못하는 새 경로는 안전하게 코드와 사이트 검사를 모두 선택합니다. `npm run test:workflows`의 계약 테스트는 배포를 유발하는 모든 추적 파일이 `release_verification`도 함께 선택하는지 확인합니다(버전 전용 변경은 위 표의 예외).
CI 잡은 npm 다운로드 캐시만 사용합니다. PR 간에는 빌드·브라우저 캐시를 공유할 수 없어 캐시 유지 비용이 절감 시간보다 큽니다.

호스트 러너, 읽기 전용 포크 PR, `github-pages` 환경 경계는 [환경 정책](../05.environment/0002-environment-charter.md#러너-및-시크릿-경계)이 소유합니다.
최종 집계 잡 `ci`는 `changes == 'success'`(분류기 `app_code` 응답 포함), `commit_and_boundary == 'success'`, `security_and_lint == 'success'`, 그리고 모든 티어 잡이 `'success'` 또는 `'skipped'`일 때만 통과하며, `dev`의 필수 상태 체크 `ci`를 제공하고 `main`에서는 `validate`와 짝을 이룹니다([브랜치 보호 규칙](../03.process/0004-git.md#branch-protection-rules) 참조).
PR 본문 편집 시 워크플로가 재실행되는 이유는 동일 커밋에서 `ci`가 건너뛰어지면 병합이 막히기 때문입니다. 따라서 리뷰와 후속 결과는 워크플로를 재실행하지 않는 PR 댓글에 기록합니다. 로컬 `PASS`와 원격 CI `PASS`는 서로 다른 입력을 검증하므로 대체할 수 없습니다.

###### Check-to-contract map

| 계약                           | 검증 수단                                                         |
| :----------------------------- | :---------------------------------------------------------------- |
| 콘텐츠, 분류 체계, 스키마      | `validate:config-contracts`, `test:contracts`                     |
| 공개 경계 및 초안 차단 가드    | `validate:config-contracts`, `validate:boundary`, `verify:export` |
| 정적 내보내기 및 라이브 동등성 | `verify:export`, `test:e2e`, `compare-export-trees.mjs`           |
| 문서 프로필 및 링크            | `scripts/validation/*.mjs`                                        |
| 커밋 메시지                    | `commitlint.config.ts`                                            |

##### Stage Gate Check

다음 수명주기 단계로 넘어가기 전에 단계 소유자와 메타데이터 일치, 종료 기준과 추적 링크 존재, 필수 승인 기록, 부정 케이스를 포함한 테스트 증거, 유효한 롤백 방안, 그리고 실패·생략된 필수 검사가 없음을 확인합니다.

##### Postflight Check

완료·병합·릴리스를 보고하기 전에 요청 범위 충족, 무관한 파일 미포함, `git diff --check` 및 선택된 검사 통과, 생성 산출물 최신화, [Review Evidence Grades](#review-evidence-grades)가 요구하는 리뷰 완료, 그리고 남은 승인 사항 명시를 확인합니다.

#### 실패 처리 및 예외 기준

##### Retirement and placement

포매터·린터 설정은 각각 하나만 유지하고 검사당 하나의 명령을 둡니다. 기존 검사를 은퇴할 때는 그 보장이 유지되는 대체 경로를 먼저 명시합니다. 불변식이 여전히 유효한 실패 테스트를 삭제하지 않습니다. 이 저장소에 실제로 존재하는 산출물에만 검사를 추가합니다.

##### Evidence Rules

정확한 명령어, 종료 코드, 핵심 수치, 그리고 커밋 종속 검사의 경우 대상 커밋 해시를 기록합니다. 테스트 픽스처, 체크리스트 표시, 만료된 CI 실행, 이전 브랜치 결과는 현재 트리의 증거가 아닙니다. 이전 결과는 입력·도구·설정·환경이 완전히 동일할 때만 재사용합니다. 증거 없는 주장은 통과가 아니라 미검증입니다. 구현 결함을 숨기기 위해 테스트를 고치지 않습니다.

## 적용과 확인

### 적용 방법

[Pre-task Check](#pre-task-check)로 시작해 [Risk-Based Gate Selection](#risk-based-gate-selection)으로 검사를 선택하고 [Postflight Check](#postflight-check)로 마무리합니다.

### 확인 기준

이 정책은 검사를 직접 실행하는 문서가 아니라 검사를 선택하는 기준입니다. 이 정책의 검증은 변경의 위험 등급이 지정한 검사가 현재 트리에서 실제로 실행되었고 그 증거가 Task 또는 PR에 기록되었음을 확인하는 것입니다.

## 관계와 출처

### 관련 문서

- `operates`: [검증 Runbook](0001-validation.md) — 정확한 로컬 검증 명령과 실행 순서.
- `requires`: [승인 정책](0003-approval.md) — 승인 분류, 발행 PR 검토 Role, 수용 경계.
- `requires`: [SDLC](../03.process/0001-sdlc.md) — 단계 게이트, 변경 유형, Task 증거 형식.
- `requires`: [Git 정책](../03.process/0004-git.md) — 브랜치 역할, 보호 검사, 병합 규칙.
- `requires`: [환경 정책](../05.environment/0002-environment-charter.md) — 런타임 핀, 호스트 러너, 시크릿 경계.
- `related`: [축약 GitFlow·계층화 CI·릴리스 배포 아키텍처](../02.architecture/01.descriptions/0004-git-ci-and-release-delivery.md) — CI 티어와 배포 게이트 아키텍처 관점.
- `related`: [이중 인입 레인 및 비중복 계층화 CI 결정](../02.architecture/02.decisions/0003-dual-lane-intake-and-tiered-ci.md) — 비중복 티어 배치 결정 기록.

### 외부 근거

- [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
