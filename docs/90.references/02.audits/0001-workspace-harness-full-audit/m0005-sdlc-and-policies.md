---
title: "개발·SDLC 및 정책 영역 감사 (SDLC #1~#5, 정책 #1~#3)"
version: "0.2.0"
type: "reference/audit"
status: "draft"
owner: "doc-governor"
updated: "2027-01-01"
artifact_id: "AUD-0001-m0005"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
---

# 개발·SDLC 및 정책 영역 감사 (SDLC #1~#5, 정책 #1~#3)

## 문서 개요

### 목적과 독자

개발 및 SDLC 5개 항목(브랜치·워크트리, SDD+TDD+코드 리뷰, 문서·코드·테스트 통합 리뷰, 병목 없는 적응형 SDLC, `docs/` SDLC 구조)과 정책 3개 항목+클린업(시크릿 보안, 버전 업데이트 및 보안 등급 `High` 즉시 업데이트 예외, 파일명 규칙, 임시 파일·폴더 완전 삭제)을 전수 감사한 증거입니다. 독자는 운영자, `doc-governor`, `devops-engineer`, `qa-engineer`입니다.

### 책임과 적용 범위

대상은 `docs/00.workspace/{03.process,04.quality,05.environment,06.maintenance}/**`, `docs/05.operations/01.guides/0003-code-review-and-pr-guide.md`, `.github/dependabot.yml`, `.husky/*`, `scripts/audit/**`입니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `feat/windows-portability-and-policy-sync` (`7940313`).
- 본 저장소의 브랜치 모델은 파라미터화된 `git-flow-lite` (`feature/* -> dev -> main`, `hotfix/* -> main`, `publication/* -> main`)입니다.

### 본문과 규칙

#### Subject

SDLC #1~#5 및 정책 #1~#3(보안·버전 업데이트 `High` 예외·파일명·임시 파일/폴더 완전 삭제)의 준수 현황과 갭.

#### Read Coverage

- 읽은 파일: `docs/00.workspace/03.process/{0001-sdlc.md,0002-document-lifecycle.md,0003-documentation.md,0004-git.md,0006-git-workflow.md}`, `docs/00.workspace/04.quality/{0002-quality.md,0003-approval.md}`, `docs/00.workspace/05.environment/0002-environment-charter.md`, `docs/00.workspace/06.maintenance/0001-maintenance.md`, `docs/05.operations/01.guides/0003-code-review-and-pr-guide.md`, `.github/dependabot.yml`.
- 미관측 한계: Dependabot 보안 업데이트 자동 PR 발화 시점과 실환경 GitHub Security Advisory 알림 연동은 저장소 설정 기준 정적 검토만 수행했습니다.

#### Findings

##### Evidence

| Finding ID | Requirement                                                      | Evidence                                                                                                                                                                                                                                                                                                                             | Classification     | Action                                                                                                                                                                                             | Owner                | Acceptance                                                                        |
| ---------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------- |
| SDLC-01    | SDLC #1 브랜치·워크트리 통일 거버넌스                            | `0004-git.md`와 `0006-git-workflow.md` 이원화를 PR #388(`3ac1c9b`)에서 한글 단일 정본 `0004-git.md`(`WS-PRC-0004` `4.0.0`)으로 통합하고 `.worktrees/` 병렬 워크트리 규약을 반영, `WS-PRC-0006` 은퇴 완료                                                                                                                             | Resolved (PR #388) | 현행 단일 정본과 `document-history.unit.test.ts` 유지                                                                                                                                              | `doc-governor`       | `validate:docs`, `validate-cross-links.mjs`, `document-history.unit.test.ts` PASS |
| SDLC-02    | SDLC #2, #3 SDD+TDD+리뷰 통합 거버넌스                           | `0001-sdlc.md`(Spec/Design/Plan/Task 패키지)와 `0002-quality.md`(Low/Medium/High 위험 등급 리뷰), `GDE-0003`(PR 댓글 리뷰 기록)이 잘 정의됨. 단, 네이티브 TDD(실패 테스트 선작성→구현→리팩터링) 절차와 독립 검수 에이전트(`independent-evaluator`) 판정 규격 연결이 부분적                                                           | Partial            | `0002-quality.md`에 TDD 실패 선재현 및 독립 검수 기준 명문화                                                                                                                                       | `qa-engineer`        | 문서 프로필·교차 링크 PASS                                                        |
| SDLC-03    | SDLC #4, #5 병목 없는 적응형 SDLC & `docs/` 구조                 | `0001-sdlc.md`가 경량 변경(Fast-track)과 Spec 패키지 변경(2-Track)을 구분하며 `docs/02.architecture` 폐지(`SPEC-0016`)로 병목 단계를 이미 제거함. 단, 구현 중 에이전트 대기 병목을 줄이는 단일 `verify:fast` 명령 연결이 필요                                                                                                        | Partial            | `npm run verify:fast` 추가 및 `0001-validation.md`·`0002-quality.md` 반영                                                                                                                          | `devops-implementer` | `npm run verify:fast` PASS                                                        |
| POL-01     | 정책 #1 Secret 등 보안 통일 거버넌스                             | `.husky/pre-commit`/`pre-push` 글로벌 훅, `validate:boundary`, `.claude/settings.json` 비밀 파일 읽기 차단, `pages-build-deploy.yml` 무시크릿 경계가 구현됨. 단, CI `gitleaks` 스캔 및 `.env.example` 동기화 검증이 누락                                                                                                             | Partial            | CI `gitleaks` 스캔 추가(40자리 SHA 고정, 무시크릿) 및 보안 경계 문서 최신화                                                                                                                        | `devops-implementer` | CI `security_and_lint` `gitleaks` PASS                                            |
| POL-02     | 정책 #2 버전 업데이트 및 보안 등급 `High` 0일 즉시 업데이트 예외 | `0001-maintenance.md:49`와 `.github/dependabot.yml`에 일반 7일(patch/minor/actions)·14일(major) 쿨다운이 있으나, `severity in {high, critical}`(CVSS `>= 7.0`, KEV/EPSS 우선)만 0일 즉시 우회(`automerge: false`)하고 `low`/`moderate`는 일반 쿨다운을 유지하는 명시 규칙과 자동 감사 게이트(`check-security-advisories.mjs`)가 부재 | Gap                | `scripts/audit/check-security-advisories.mjs` + 단위 테스트 구현, 야간 워크플로 연동, `0001-maintenance.md`(한글화 포함) 및 `.github/dependabot.yml` 주석에 `high`/`critical` 0일 우회 정책 명문화 | `devops-implementer` | `security-advisories.unit.test.ts` 및 야간 워크플로 계약 테스트 PASS              |
| POL-03     | 정책 #3 파일명 규칙 & 임시 파일·폴더 완전 삭제                   | `0003-documentation.md:97-115`에 Stage별 문서 파일명 규칙(`####-<slug>.md`, `tsk-####-<slug>.md`, `m####-<slug>.md`)이 엄격히 정의됨. 단, `0001-maintenance.md:107-112`가 레거시 `.workspace/` 파일 삭제만 언급하며 `.workspace-tmp/` **임시 폴더 자체 완전 삭제** 및 잔존 임시 폴더 0건 검증 훅이 미반영                            | Partial            | `.gitignore`에 `.workspace-tmp/`·`.workspace-sessions/` 추가 완료. `0001-maintenance.md`에 임시 파일·폴더 완전 삭제 규칙 명시 및 종료 검증 반영                                                    | `doc-governor`       | 작업 종료 시 `.workspace-tmp/` 및 세션 임시 폴더 잔존 0건                         |

- 근거 시점: 2027-01-01, 브랜치 `feat/windows-portability-and-policy-sync` (`7940313`).

##### Conflicts and Gaps

1. **`0004-git.md`와 `0006-git-workflow.md` 이원화 (PR #388 해소)**: `0004-git.md` 한글 단일 정본으로 통합하고 `WS-PRC-0006`을 은퇴했습니다.
2. **보안 업데이트 `High`/`Critical` 0일 우회 자동화 결손**: `npm run audit:deps` 명령은 있으나 `high`/`critical`만 실패 처리하고 `low`/`moderate`는 쿨다운 권고로 구분하는 결정론적 게이트 스크립트가 없습니다. `scripts/audit/check-security-advisories.mjs`로 구현합니다.
3. **임시 폴더 잔존**: 로컬 `.workspace/`에 과거 일회성 로그·스크립트가 누적되어 있어, 작업 종료 시 run 소유 임시 폴더(`.workspace-tmp/` 및 세션 일회성 하위 폴더) 완전 삭제를 엄격히 집행해야 합니다.

#### Actions

##### Owners

- `doc-governor`: `SDLC-01`, `POL-03` (`0004-git.md` 통합, `WS-PRC-0006` 은퇴, 임시 폴더 삭제 정책 명시).
- `devops-implementer`: `SDLC-03`, `POL-01`, `POL-02` (`verify:fast`, CI `gitleaks`, `check-security-advisories.mjs`, `0001-maintenance.md` 보안 0일 우회 반영).
- `qa-engineer`: `SDLC-02` (`0002-quality.md` TDD·독립 검수 기준 보강).

##### Acceptance Conditions

- `0004-git.md` 단일화 후 `validate:docs`·`validate-cross-links.mjs` PASS, `check-security-advisories.mjs` 단위 테스트 PASS, 종료 시 세션 임시 폴더 잔존 0건.

## 적용과 확인

### 적용 방법

`SDLC-01`은 `feat/windows-portability-and-policy-sync` PR에서 완료하고, `POL-01`·`POL-02`·`SDLC-03`은 `feat/ci-security-coverage-and-nightly` PR에서 완료합니다.

### 확인 기준

```bash
npm run validate:docs
node scripts/validation/validate-cross-links.mjs
npm run test:unit
```

## 관계와 출처

### 관련 문서

- `requires`: [AUD-0001 묶음 안내](./README.md) — 감사 묶음 구조.
- `related`: [Git 정책](../../../00.workspace/03.process/0004-git.md) — 브랜치·PR·릴리스·워크트리 정책.
- `related`: [유지보수 정책](../../../00.workspace/06.maintenance/0001-maintenance.md) — 의존성 쿨다운·보안 예외·임시 영역 정리.

### 외부 근거

- [GitHub Dependabot Cooldown and Security Updates](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference) — 쿨다운과 보안 업데이트 우선 적용 규칙.
- [CISA Known Exploited Vulnerabilities (KEV) Catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) — 긴급 보안 패치 우선순위 기준.
