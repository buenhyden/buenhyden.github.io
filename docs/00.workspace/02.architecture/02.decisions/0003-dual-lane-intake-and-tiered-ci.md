---
title: "이중 인입 레인 및 비중복 계층화 CI 결정"
version: "1.1.1"
type: "governance/workspace-architecture-decision"
status: "active"
owner: "architect"
updated: "2027-01-02"
artifact_id: "WS-ADR-0003"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture decisions in PR #324 (2026-12-30)"
---

# 이중 인입 레인 및 비중복 계층화 CI 결정

## 문서 개요

### 목적과 독자

이 결정 기록은 저장소가 두 개의 엄격히 분리된 변경 인입 레인(`feature/* -> dev -> main`의 SDLC 사이트 변경 vs `publication/* -> main`의 콘텐츠 전용 발행 PR)을 강제하고 각 QA·배포 검사를 하나의 비중복 CI 티어에만 배치하는 이유를 기록합니다. 브랜치 규칙이나 CI 워크플로를 변경하는 유지보수자, `architect`, `devops-engineer`, `devops-implementer`, 리뷰어가 읽습니다.

### 책임과 적용 범위

이 결정은 `.husky/`, `.github/workflows/`, `scripts/lib/git/pr-review-triage.mjs` 전반의 저장소 인입 분리, 실무 축약형 GitFlow 승격 게이트, CI 티어 소유권을 규율합니다. 세부 브랜치 보호 설정은 [Git 정책](../../03.process/0004-git.md)에, 정확한 단계별 매트릭스는 [품질 정책](../../04.quality/0002-quality.md#ci-gate-placement)에 유지합니다.

## 내용 계약

### 입력과 전제

- 인입 레인 정의는 [워크스페이스 목적 및 경계 정책](../../01.project/0001-workspace.md)에 있습니다.
- 축약형 GitFlow와 Release Please 규칙은 [Git 및 저장소 거버넌스 정책](../../03.process/0004-git.md)에 있습니다.
- 병합 및 발행 승인 경계는 [승인 및 보호 작업 정책](../../04.quality/0003-approval.md)에 있습니다.

### 본문과 규칙

#### 현재 맥락과 결정 동인

이 저장소는 하나의 공개 코드베이스에서 성격이 근본적으로 다른 두 워크플로를 처리합니다:

1. **사이트 엔지니어링 및 리뉴얼**: SDLC 통제 아래 이 저장소에서 수시로 작성되는 코드·스타일·테스트·스크립트·거버넌스 변경.
2. **콘텐츠 발행**: 비공개 `blog-data` 저장소에서 유입되는(또는 `content/pages/` 단독 유지보수용) 게시 한·영 글과 분류 갱신으로, SDLC Spec 절차 대신 엄격한 공개 경계 검토가 필요함.

모든 로컬 커밋과 `feature/* -> dev` 통합 PR마다 전체 Next.js 빌드와 Playwright E2E를 돌리면 러너 시간과 일상 반복 속도가 낭비되며, `publication/*` PR에 사이트 코드가 섞이면 소유권이 흐려지고 SDLC 검토가 우회될 위험이 생깁니다.

#### 검토한 대안

1. **단일 트렁크(`main` 전용) + 모든 PR마다 전체 `quality:gate` 실행**: 브랜치 구조는 가장 단순하지만 작은 문서·단위 변경까지 전체 빌드와 Playwright E2E 비용을 치러야 하며, 단일 Pages 배포와 Release Please 주기 전에 기능 통합을 묶기 어렵습니다.
2. **사이트와 콘텐츠 전반의 무제한 PR 경로 허용**: `publication/*` PR이 게시글과 함께 사이트 코드 수정도 담도록 허용합니다. 발행 검토 Role(`publication-reviewer`, `content-package-auditor`, `public-boundary-guard`)은 콘텐츠와 공개 경계 검토에 특화되어 SDLC 앱 검토를 맡지 않으므로 기각했습니다.
3. **이중 인입 레인 + 축약 GitFlow + 비중복 계층화 CI(채택)**: 사이트 변경은 `feature/* -> dev -> main`으로, `publication/* -> main`은 `content/**`, `public/images/content/**`, `config/taxonomy/**`로 격리(`pr-review-triage.mjs` 강제)하고, 각 검사를 하나의 단계에만 배치합니다(Husky staged 위생 → `dev` 빠른 통합 → `main` 릴리스·승격 빌드 및 E2E → `pages-build-deploy.yml` 단일 재빌드 + SHA-256 감사 + 배포 후 스모크).

#### 선택된 결정과 이유

**대안 3**을 채택합니다: `pr-review-triage.mjs`와 워크플로 계약 테스트로 이중 인입 레인과 경로 라우팅 기반 비중복 CI 티어를 강제합니다.

채택 사유:

- **명확한 위험 격리**: 사이트·콘텐츠가 섞인 발행 PR은 검토 시작 전에 `changes` 잡에서 즉시 실패하며, `publication/*` PR은 허용 경로가 이야기 장면을 바꿀 수 없으므로 `@story-matrix` 브라우저 테스트만 생략합니다.
- **릴리스 증명을 약화하지 않는 빠른 반복**: `feature/* -> dev`는 영향받는 빠른 검사(`code`, `content_contracts`, `documents`)만 실행하고, `dev -> main`은 `dev`에서 이미 검증된 `code`/`content_contracts`를 반복하지 않고 단일 `next build`, `verify:export`, Playwright WCAG AA E2E, `validate`를 실행합니다.
- **검증된 커버리지 일치**: `npm run test:workflows`가 `pages-build-deploy.yml`을 유발하는 모든 추적 경로가 `ci.yml`의 `release_verification`도 함께 유발하는지 기계적으로 확인합니다(버전 전용 Release Please PR 예외).

#### 긍정적·부정적 영향 및 후속 조치

**긍정적 영향**:

- `feature/* -> dev` 통합 PR의 CI 지연이 줄고 단일 워크플로 내 중복 Next.js 빌드가 0건이 됩니다.
- Classic Branch Protection(`dev`: `ci`, `strict: true`; `main`: `validate` + `ci`, `strict: false`)과 병합 커밋 출처 보존(`--merge`) 아래 예측 가능한 1인 운영이 가능합니다.

**부정적 영향 및 트레이드오프**:

- `main`에 직접 병합된 `hotfix/*`와 `publication/*` PR은 다음 `dev -> main` 승격 전에 `chore/*` PR로 `dev`에 역동기화해야 합니다(`git log --no-merges origin/dev..origin/main`이 비어 있어야 함).
- `pr-review-triage.mjs`, `.github/labeler.yml`, `ci.yml`, `pages-build-deploy.yml`의 경로 규칙은 함께 갱신하고 `test:workflows` 및 `pr-review-triage.unit.test.ts`로 검증해야 합니다.

**후속 조치**:

- `pr-review-triage.mjs`가 미지정 경로를 코드·사이트 검사 대상으로 안전 기본(fail-safe) 라우팅하도록 유지합니다.
- `npm run test:workflows`를 통해 `pages-build-deploy.yml`의 `paths-ignore`와 `release_verification` 정합성을 유지합니다.

## 적용과 확인

### 적용 방법

브랜치를 만들기 전에 모든 변경을 Site Change 또는 Publication PR로 분류하며, 최상위 경로를 추가하거나 `.github/workflows/*.yml`을 수정할 때마다 트리아지와 워크플로 계약을 검증합니다.

### 확인 기준

```bash
npm run test:workflows
npm run test:unit -- tests/unit/pr-review-triage.unit.test.ts
```

## 관계와 출처

### 관련 문서

- `designs`: [워크스페이스 제어 평면 및 저장소 토폴로지 아키텍처](../01.descriptions/0001-workspace-control-plane.md) — 워크스페이스 제어 평면 내 이중 인입 레인 매핑.
- `designs`: [축약 GitFlow·계층화 CI·릴리스 배포 아키텍처](../01.descriptions/0004-git-ci-and-release-delivery.md) — Git·Husky·CI·Pages·Release Please 토폴로지 상세.
- `requires`: [워크스페이스 목적 및 경계 정책](../../01.project/0001-workspace.md) — 이중 레인 경계와 허용 발행 경로 소유.
- `requires`: [Git 및 저장소 거버넌스 정책](../../03.process/0004-git.md) — 브랜치 역할, 보호 규칙, 역동기화 의무 소유.
- `requires`: [품질 및 검증 정책](../../04.quality/0002-quality.md) — 비중복 CI 게이트 배치 표 소유.

### 외부 근거

이 인입 및 계층화 모델을 강제하는 외부 표준은 없으며, 불변식은 `.github/scripts/validate-pages-workflow.mjs`와 `tests/unit/pr-review-triage.unit.test.ts`로 검증합니다.
