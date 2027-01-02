---
title: "워크스페이스 유지보수 정책"
version: "3.0.1"
type: "governance/workspace-maintenance-guide"
status: "active"
owner: "doc-governor"
updated: "2027-01-03"
artifact_id: "WS-MNT-0001"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# 워크스페이스 유지보수 정책

## 문서 개요

### 목적과 독자

이 정책은 기능 작업 사이에 저장소를 건전하게 유지하는 방법(의존성·보안 업데이트, 링크 점검,
생성 산출물 갱신, 일회성 임시 파일·임시 폴더 완전 삭제)을 소유합니다. 유지보수를 수행하는
운영자, `devops-implementer`, `devops-engineer`, `doc-governor` 및 에이전트를 독자로 합니다.

### 책임과 적용 범위

정기·비정기 유지보수 절차와 보존 기준이 대상입니다. 변경별 필수 검사는
[품질 정책](../04.quality/0002-quality.md)이, 작업 승인은
[승인 정책](../04.quality/0003-approval.md)이, 문서 은퇴 전 의미 승격과 삭제 순서는
[수명주기 정책](../03.process/0002-document-lifecycle.md)이 소유합니다.

## 내용 계약

### 입력과 전제

- 루트 `package.json`, `package-lock.json`, `.npmrc`가 npm 의존성을 정의합니다.
- `.github/workflows/`와 `.github/dependabot.yml`이 고정 액션 및 자동 의존성 갱신 주기를 정의합니다.
- `.workspace-tmp/`, `.workspace-memory/`, `.workspace-sessions/`는 [워크스페이스 정책](../01.project/0001-workspace.md)이
  정한 3대 Git-ignored 런타임 영역입니다(레거시 `.workspace/`는 이관 후 폐기 대상).

### 본문과 규칙

#### 대상 자산과 보존 기간

| Asset                                                                         | Upkeep                                                                                                                                                                                                                           | Owner                |
| :---------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------- |
| npm dependencies                                                              | PR 경유 갱신; `low`/`moderate` 일반 업데이트는 patch·minor 7일, major 14일 쿨다운 유지; **`high`/`critical`(또는 CVSS `>= 7.0`, KEV/EPSS 우선) 보안 취약점은 쿨다운 미충족이어도 0일 즉시 우회 업데이트(`automerge: false`)**    | `devops-implementer` |
| First-party packages (`@buenhyden/design-system`, `@buenhyden/design-tokens`) | 운영자 직접 발행 패키지이므로 대기 기간 없이 수동 PR로 갱신(아래 해시 대조 및 High 리뷰 규칙 준수)                                                                                                                               | `devops-implementer` |
| GitHub Actions                                                                | 모든 액션을 40자리 커밋 SHA에 고정하고 PR로 갱신(`high`/`critical` 취약점은 0일 즉시 우회)                                                                                                                                       | `devops-implementer` |
| Generated artifacts                                                           | `src/generated/{image,story}-manifest.json`, 정적 검색 색인, RSS/사이트맵은 `npm run prebuild`로, `src/app/design-system.txt`는 `npm run ds:css`로 재생성                                                                        | Change author        |
| Site links                                                                    | 내부 링크, 실제 이미지 크기, 정적 내보내기 불변식은 `npm run verify:export`로 검증                                                                                                                                               | `devops-engineer`    |
| Document links                                                                | `docs/` 및 에이전트 루트 교차 링크는 `scripts/validation/validate-cross-links.mjs`로 검증                                                                                                                                        | `doc-governor`       |
| `.workspace-tmp/` 임시 실행물                                                 | 작업 종료 시 일회성 파일과 실행 소유 `.workspace-tmp/<session-id>/` 및 빈 `.workspace-tmp/` **폴더 자체**를 완전 삭제(`scripts/ops/clean-workspace-tmp.mjs`); 영구 상태는 `.workspace-memory/template-feedback.json`에 분리 보관 | The run's owner      |

#### 정기 점검 및 분석 절차

##### Dependency and Security Updates

1. `node scripts/audit/check-security-advisories.mjs --run`(또는 `npm run audit:deps`)을 실행해
   심각도별 취약점 건수와 CVSS 점수를 기록합니다. 야간 배치
   (`.github/workflows/nightly-security-and-regression.yml`)도 매일 같은 게이트를 자동 실행합니다.
2. **보안 등급 `High`/`Critical` 0일 즉시 우회 원칙**:
   - `severity in {high, critical}`이거나 CVSS `>= 7.0`인 취약점(CISA KEV 등재 또는 EPSS 상위
     우선)이 감지되면 7일/14일 날짜 쿨다운을 충족하지 못했더라도 **0일 즉시 보안 업데이트 PR**을
     진행합니다.
   - 0일 우회 보안 PR이라도 **자동 병합(`automerge: false`)을 금지**하며, CI 필수 검사 통과와
     사람의 변경 검토 후 [Git 정책](../03.process/0004-git.md) 절차에 따라 병합합니다.
   - `low` 및 `moderate`(CVSS `< 7.0`) 업데이트는 일반 쿨다운(patch·minor·actions 7일, major 14일)을
     그대로 유지해 공급망 오배포를 필터링합니다.
3. 일반 업데이트는 의존성 그룹당 1개 PR로 나누고 필요 시 `npm install --package-lock-only`로
   lockfile을 갱신합니다.
4. [품질 정책](../04.quality/0002-quality.md)이 선택한 검사를 모두 통과한 뒤에만 병합하며,
   필수 검사가 실패한 의존성 PR은 절대 병합하지 않습니다.

##### First-Party Packages

퍼스트파티 패키지는 `@buenhyden/design-system`과 `@buenhyden/design-tokens` 두 종입니다.
일반 쿨다운은 외부 패키지의 결함·악성 배포를 거르기 위한 장치이며, 이 두 패키지는 운영자가
직접 발행하므로 대기 기간 예외를 적용합니다. 예외는 두 패키지에만 한정되며 함께 올라오는
외부 전이 의존성은 일반 쿨다운과 보안 기준을 그대로 따릅니다.

lockfile 해시만으로는 패키지 내부 코드를 보장하지 못하므로, 사용 전에
`buenhyden/hy.design-system` 릴리스의 배포 파일·변경 내용과 해시를 대조합니다. 해시가
다르거나 설명할 수 없는 변경이 있으면 업데이트를 중단합니다. 퍼스트파티 갱신은 High 위험
등급이며 운영자 최종 diff 검토를 거칩니다. 갱신 절차는
[GDE-0001](../../05.operations/01.guides/0001-design-system-usage.md)을 따르며, 패키지 결함으로
검사가 실패하면 이전 판본을 유지하고 `buenhyden/hy.design-system`에 이슈를 등록합니다.

##### Link Checks

1. 라우트를 추가·이동한 사이트 변경 후에는 `npm run build`와 `npm run verify:export`를
   실행합니다.
2. 문서 변경 후에는 `node scripts/validation/validate-cross-links.mjs`를 실행합니다.
3. 깨진 링크는 경로를 제외해 숨기지 말고 원본을 수정합니다.

##### Template improvements

이 저장소가 공유 폴더에서 교정한 항목은 상위 템플릿 개선의 근거가 됩니다. 운영자가 주간
보고를 켠 동안(2026-12-31 활성화, 온·오프 결정은 운영자 단독) 7일이 경과하면 세션 시작 시
알림이 표시되며 [template-feedback](../../../.agents/skills/template-feedback/SKILL.md)
스킬의 절차를 따릅니다. 꺼져 있는 동안에는 아무것도 보고하거나 등록하지 않습니다.

##### End-of-Run Cleanup

로컬 작업이 끝나면 실행 중 생성한 일회성 파일과 스크립트뿐만 아니라 **실행이 소유한 임시
폴더(`.workspace-tmp/<session-id>/` 및 비어 있거나 세션이 끝난 `.workspace-tmp/` 폴더 자체)까지
반드시 완전 삭제**합니다(`scripts/ops/clean-workspace-tmp.mjs`). Task가 인용할 증거는 먼저
민감 정보를 제거한 뒤 소유 문서로 옮기며, `.workspace-tmp/`·`.workspace-memory/`·`.workspace-sessions/`
아래 파일은 절대 공식 증거로 인용하지 않습니다. 다른 활성 세션의 잠금·파일이나 영구 상태 파일
`.workspace-memory/template-feedback.json`은 임의로 지우지 않으며, 비정상 종료로 남은 죽은 PID 잠금과
고아 `.workspace-tmp/`는 `scripts/lib/runtime/session-recovery.mjs`로 회수합니다.

#### 장애 복구 및 롤백 절차

병합 후 사이트를 깨뜨린 의존성 업데이트는 검토된 revert PR로 되돌린 뒤 수정과 함께 재적용합니다.
깨진 Pages 배포는 수정 또는 revert PR을 `main`에 병합해 새 커밋으로 재배포하며, 이미 발행된
릴리스 태그는 절대 재작성하지 않습니다.

#### 중단 조건

- 업데이트 후 필수 검사가 실패했는데 원인이 규명되지 않은 경우.
- 업데이트가 secret, workflow 권한 또는 저장소 설정 변경을 요구하는 경우.
- 수정 판본이 없는 `critical` 취약점이 보고된 경우(즉시 운영자에게 에스컬레이션).

## 적용과 확인

### 적용 방법

1. [대상 자산과 보존 기간](#대상-자산과-보존-기간)에서 대상 자산을 확인합니다.
2. 해당 절차에 따라 점검·갱신을 수행하고 실행 명령과 결과를 PR에 기록합니다.
3. [중단 조건](#중단-조건)에 해당하면 즉시 중단하고 운영자에게 보고합니다.

### 확인 기준

```bash
node scripts/audit/check-security-advisories.mjs --run
npm run audit:deps
npm run verify:export
node scripts/validation/validate-cross-links.mjs
```

## 관계와 출처

### 관련 문서

- `requires`: [워크스페이스 정책](../01.project/0001-workspace.md) — 저장소 루트와 3대 런타임 영역(`.workspace-tmp/`·`.workspace-memory/`·`.workspace-sessions/`) 경계.
- `requires`: [SDLC](../03.process/0001-sdlc.md) — 퍼스트파티 갱신 PR 기록과 Spec 기준.
- `requires`: [품질 정책](../04.quality/0002-quality.md) — 의존성·퍼스트파티 갱신 필수 검사와 야간 배치.
- `operates`: [검증 Runbook](../04.quality/0001-validation.md) — 로컬 검증 및 보안 감사 명령.
- `requires`: [Git 정책](../03.process/0004-git.md) — 병합·revert PR 규칙.
- `requires`: [환경 정책](../05.environment/0002-environment-charter.md) — 런타임 및 디자인 시스템 판본 고정.
- `related`: [워크스페이스 제어 평면 아키텍처](../02.architecture/01.descriptions/0001-workspace-control-plane.md) — 작업공간 루트 및 산출물 소유 지도.

### 외부 근거

- [Keeping your actions up to date with Dependabot](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/keeping-your-actions-up-to-date-with-dependabot) — GitHub Actions 자동 갱신 및 쿨다운 기준.
- [npm audit](https://docs.npmjs.com/cli/commands/npm-audit) — lockfile 취약점 JSON 감사 규격.
- [CISA Known Exploited Vulnerabilities (KEV) Catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) — 긴급 보안 패치 우선순위 기준.
