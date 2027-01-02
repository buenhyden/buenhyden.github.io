---
title: "배포 Runbook"
version: "2.7.1"
type: "operation/runbook"
status: "active"
owner: "devops-engineer"
updated: "2027-01-01"
artifact_id: "RUN-0003"
layer: "operations"
scope:
  subject: "pages"
  layer: "product"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 배포 Runbook

## 문서 개요

### 목적과 독자

운영자와 `devops-engineer`가 공개 블로그를 배포하거나 다시 배포하고, 실패하면 복구하는 절차다.

### 책임과 적용 범위

이 저장소의 `.github/workflows/pages-build-deploy.yml`(Pages CI Build and Deploy)이 대상이다.
이 workflow는 사이트 산출물에 영향이 있는 `main` push(`paths-ignore`로 문서·거버넌스·테스트 전용 푸시는 재배포를 생략) 또는 `main`에서의 수동 실행(`workflow_dispatch`)으로 현재 커밋만 빌드·검증·배포하며, GitHub Packages의 `@buenhyden/design-system`을 설치해 `./out`을 생성한다.

## 내용 계약

### 입력과 전제

- 병합, 수동 실행, 재시도, rollback 각각의 승인을 확인한다.
- 로컬 검사는 저장소 루트에서 [환경 정책](../../00.workspace/05.environment/0002-environment-charter.md)의 Node 런타임으로 실행한다.
- 입력은 `main`의 정확한 커밋이다. workflow는 그 커밋을 checkout하고 `git rev-parse HEAD`가 `${BLOG_SOURCE_SHA}`와 일치하는지 확인한다.
- 의존성 설치는 실행마다 발급되는 `github.token`으로 GitHub Packages를 읽는다. repository secret은 쓰지 않는다. 설치가 `403`으로 실패하면 두 패키지 설정의 Manage Actions access에 이 저장소의 읽기 권한이 있는지 확인한다.
- 배포는 GitHub Actions Pages(`github-pages` Environment)로 한다. `build` 작업은 `contents: read`와 `packages: read`만, `deploy` 작업만 `pages: write`와 `id-token: write`를, `smoke_post_deploy` 작업은 `permissions: {}`로 실행한다.

### 본문과 규칙

#### Trigger and Scope

##### Trigger

사용자가 공개 블로그(`https://buenhyden.github.io/`)의 배포 또는 배포 재시도를 명시적으로 요청했을 때 사용한다. 일반 변경은 `feature/* -> dev` 통합을 거쳐 `dev -> main` 승격 PR로, 긴급 수정은 `hotfix/* -> main` PR로 진입하며, `main`에 병합하면 배포 workflow가 자동으로 시작되므로 `main` 병합 승인이 곧 배포 승인이다. 로컬 검증 성공은 원격 작업 승인이 아니다.

#### Procedure

##### Steps

| Step | Action                                                                                                     | Expected Result                                                 | On Failure                                   |
| ---- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------- |
| 1    | 배포 workflow 계약과 단위 테스트를 로컬에서 확인한다.                                                      | 계약 검사와 `node --test`가 통과한다.                           | Stop Conditions에 따라 병합하지 않는다.      |
| 2    | 자급자족 정적 빌드(`npm run build`[자동 `prebuild` 포함] -> `verify:export`)와 테스트를 로컬에서 실행한다. | `./out` 검증, 계약/단위 테스트, Playwright E2E가 모두 통과한다. | 원인을 고친 뒤 다시 실행한다.                |
| 3    | 병합·수동 실행·재시도·rollback의 작업 승인을 각각 확인한다.                                                | 각 작업의 승인이 확인된다.                                      | 승인이 없으면 해당 작업을 진행하지 않는다.   |
| 4    | `main`에 병합하거나 승인된 수동 실행을 한다.                                                               | `build`·`deploy`·`smoke_post_deploy` 세 작업이 모두 성공한다.   | 실행 식별자와 오류 요약을 보존하고 중단한다. |
| 5    | 공개 사이트의 HTML 서명, 피드/사이트맵, 404 동작을 확인하고 기록한다.                                      | 실행 식별자와 배포 커밋·URL이 기록된다.                         | Escalation에 따라 다음 소유자에게 넘긴다.    |

표의 단계별 명령과 세부 동작이다. 3단계는 표의 내용이 전부다.

- 1단계:

  ```bash
  npm run test:workflows
  ```

  기대 결과는 `.github/scripts/validate-pages-workflow.test.mjs`와 `.github/scripts/validate-pages-workflow.mjs` 모두 종료 코드 `0`이다.

- 2단계: `npm run build`가 `prebuild`를 1회 자동 실행하므로 `prebuild`를 중복 선행 호출하지 않는다.

  ```bash
  npm run build
  npm run verify:export
  npm run test:contracts
  npm run test:unit
  npm run test:e2e
  ```

  `prebuild`는 `scripts/media/build-content-media.mjs`, `scripts/validate/validate-config-contracts.mjs`, `scripts/content/generate-static-seo-and-search.mjs`를 순서대로 실행해 `public/{search-index.{ko,en}.json,rss.{ko,en}.xml,feed.xml,sitemap.xml,robots.txt,.nojekyll}`을 생성한다. `verify:export`는 `scripts/audit/verify-static-export.mjs`로 `./out/`의 `.nojekyll`, `404.html`, 실제 이미지 크기, 내부 링크, 글마다 정적 HTML의 `h1` 하나와 본문 글자, 언어 격리, JSON-LD 안전성, 비즈니스/개발 잔재 부재를 검증한다.

- 4단계: `dev -> main` 승격 PR(또는 `hotfix/* -> main` PR)에서 Release/Promotion Tier(`build`[자동 `prebuild`], `verify:export`, `test:e2e`)가 통과한 뒤 `main`에 병합하거나 승인된 수동 실행을 한다. `pages-build-deploy.yml`은 문서·거버넌스·테스트 전용 푸시를 `paths-ignore`로 건너뛰며(수동 `workflow_dispatch`는 항상 실행), 중복 린트·단위·E2E·이중 `prebuild`를 반복하지 않고 `main`의 정확한 커밋에서 npm 캐시 없이 `npm ci` -> `npm run build` -> `npm run verify:export`를 수행한 뒤 `./out` 경계(`out/content/*` 및 `*.md` 차단, 공개 `out/images/content/*` 허용)와 `actions/upload-pages-artifact@v5`가 패키징하는 비-숨김 공개 파일(`! -path '*/.*'`) 매니페스트의 `diff`·SHA-256 양방향 아카이브 무결성을 검증하고 `actions/deploy-pages`로 배포한다. `hotfix/*` 또는 `publication/*`를 `main`에 병합한 뒤에는 `dev`에 역병합해 동기화한다. 버전을 올리는 승격은 [릴리스 절차](../../00.workspace/03.process/0004-git.md#release-procedure)대로 버전 PR을 먼저 `dev`에 병합하며, 태그와 GitHub Release는 승격 PR이 `main`에 병합될 때 생긴다.
- 5단계: 배포 완료 후 `smoke_post_deploy`가 `/`, `/ko/`, `/en/`, `/ko/archive/`, `/en/archive/`, `/ko/pages/about/`, `/en/pages/about/`, `/ko/pages/projects/`, `/ko/pages/skills/`, `/ko/privacy/`, 정적 피드/사이트맵 및 `404` 응답의 `data-site-signature`와 `data-source-sha`를 검증한다.

##### Stop Conditions

- `npm run test:workflows` 또는 `npm run verify:export`가 종료 코드 `0`이 아니면 병합하지 않는다.
- 작업 승인이 확인되지 않으면 병합·수동 실행·재시도를 하지 않는다.
- `smoke_post_deploy`가 HTML 서명, 커밋 SHA, 피드 또는 404 불일치를 보고하면 다음 배포를 멈추고 원인을 확인한다.

#### Unverified Conditions

- 로컬 검증(`prebuild`, `build`, `verify:export`, `test:e2e`)은 GitHub Actions hosted 실행 및 실제 GitHub Pages CDN 전파를 대체하지 않는다.
- 배포 artifact는 언제나 정확한 커밋에서 새로 빌드하며, 이전 실행의 artifact를 재사용하지 않는다.
- billing이나 러너 제약으로 시작하지 못한 hosted job은 PASS가 아니다. 차단 결과를 보존하고 조건이 해결된 뒤 실제 hosted 실행 증거를 확보한다.

#### Escalation

##### Next Owner

공개 사이트가 열리지 않거나, 잘못된 내용이나 비공개 정보가 공개되었거나, 배포를 되돌려야 하면 사고다. 에이전트는 바로 운영자에게 알리고, 운영자가 사고를 선언하면 `incident-response-commander`가 [사고 기록](../04.incidents/README.md)을 시작한다.

배포 실패나 불확실한 승인은 운영자와 `devops-engineer`에게 비밀 없는 실행 식별자와 오류 요약, 필요한 원격 복구 조건으로 전달한다.
branch protection 변경, artifact 삭제, 교정 배포는 각각 별도 보호 작업이므로 추가 승인 없이 진행하지 않는다.

##### Recovery or Forward Repair

1. 승인이나 workflow 검증이 불확실하면 병합과 수동 실행을 멈춘다.
2. 실패 시 비밀 없는 실행 식별자와 오류 요약을 보존한다. 권한을 넓히거나 secret을 추가해 우회하지 않는다.
3. 배포를 되돌릴 때는 원인 커밋을 되돌리는 PR을 `main`에 병합해 다시 빌드·배포한다. 코드와 설정은 `hotfix/*` 브랜치에서, 발행한 글과 그 자산은 `publication/revert-<slug>` 브랜치에서 되돌린다. 글을 되돌리는 PR은 운영자의 지시로 에이전트가 열 수 있고 발행 PR의 검사와 운영자의 병합을 거친다. 다음 발행이 되살리지 않도록 원본 저장소도 고친다. 되돌려도 내용은 공개된 Git 이력에 남는다. 비밀 값이면 운영자가 바로 폐기하고, 이력을 지우는 일은 보호 작업이므로 운영자가 따로 정한다.
4. 디자인 시스템 갱신이 필요한 경우 [GDE-0001](../01.guides/0001-design-system-usage.md)의 갱신 절차에 따라 버전을 올리고 그 절차의 검사를 실행한다.

## 적용과 확인

### 적용 방법

[Trigger](#trigger)에 해당할 때 [Steps](#steps)를 순서대로 실행하고, [Stop Conditions](#stop-conditions)에 걸리면 멈춘다.

### 확인 기준

`build`·`deploy`·`smoke_post_deploy` 세 작업이 모두 성공해야 한다. 공개 HTML의 `data-site-signature`와 `data-source-sha`는 실행한 커밋의 40자리 SHA를 가리켜야 하며, `rss.ko.xml`, `rss.en.xml`, `sitemap.xml`, `search-index.{ko,en}.json`이 HTTP 200으로 서빙되어야 한다. 로컬 검사만 수행했다면 원격 배포 성공으로 보고하지 않는다.

## 관계와 출처

### 관련 문서

- [디자인 시스템 활용 및 운영 가이드](../01.guides/0001-design-system-usage.md)
- [에이전트 승인 정책](../../00.workspace/04.quality/0003-approval.md)
- [Git 및 저장소 거버넌스 정책](../../00.workspace/03.process/0004-git.md)
- [검증 Runbook](../../00.workspace/04.quality/0001-validation.md)

### 외부 근거

외부 자료를 기준으로 삼지 않는다. 배포 계약은 저장소의 workflow가 소유한다.
