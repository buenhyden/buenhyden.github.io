---
title: "자사 패키지 갱신 기준 실행"
version: "1.0.0"
type: "sdlc/task"
status: "completed"
owner: "doc-governor"
updated: "2026-12-24"
artifact_id: "SPEC-0008-TSK-0001"
parent_ids: ["SPEC-0008-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request on 2026-12-24: 요청사항에서 미구현/미완료된 작업이 있는지 검토해서 이어서 계속 진행한다"
---

# 자사 패키지 갱신 기준 실행

## 문서 개요

### 목적과 독자

SPEC-0008의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

두 작업 단위의 유일한 실행 기록입니다. 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `7b705872fd` (`dev`)
- 근거: 운영자의 2026-12-24 요청 "요청사항에서 미구현/미완료된 작업이 있는지 검토해서 이어서 계속 진행한다". 이 요청은 초안 작성의 근거입니다. 운영자는 이어서 "SPEC-0008 승인 기록하고 정책 문서 고쳐서 로컬 커밋"하라고 지시했습니다. 이 지시로 Spec과 Plan 1.0.0을 승인했습니다. 그 뒤 push와 `dev` 대상 PR #183, 네 분야 리뷰를 지시했고, 리뷰 지적과 이전 문제 2건을 고쳐 push하고 다시 리뷰하라고 지시했습니다. 마지막으로 "SPEC-0008의 Spec과 Plan 1.1.1을 승인하고 SPEC-0008의 기준 AC-0001~AC-0003과 SPEC-0006의 기준 AC-0001~AC-0005를 수용한 것으로 문서에 기록해 feature/first-party-updates에 push한 뒤, CI가 통과하면 PR #183을 dev에 병합"하라고 지시했습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0008-PLAN-0001-WU-0001`과 `SPEC-0008-PLAN-0001-WU-0002`를 수행해 SPEC-0008의 기준 세 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 유지보수 정책, SDLC, 품질 정책, GDE-0001에서 의존성 갱신의 기준을 찾고, 3.1.0과 3.2.0을 올린 기록과 비교했습니다. 이때는 정책을 고치지 않았습니다.
- `WU-0001`: 유지보수 정책에 자사 패키지는 기다리지 않는다는 줄과 이유, 실패했을 때의 처리를 더했습니다. SDLC의 변경 종류 표에 patch와 minor의 기록을, 그 아래에 Spec이 필요한 경우를 적었습니다. 품질 정책에 `test:e2e`와 운영 화면 비교를 더했습니다. 다른 패키지의 7일과 14일은 그대로입니다.
- `WU-0002`: GDE-0001의 갱신 절차가 세 정책을 가리키게 했습니다.
- 리뷰: PR #183의 `9f206b7c88`을 읽기 전용 에이전트 네 개가 리뷰했고 가독성이 수정을 요청했습니다. 해시와 리뷰가 탈취된 배포본을 막는다는 과장된 문장을 지우고 배포본 확인을 절차에 넣었습니다. 면제가 두 패키지에만 적용됨을 밝히고, 검사 목록은 품질 정책 한 곳에만 두고, 가이드에 운영 화면 비교와 PR 기록 단계를 더했습니다.
- 재리뷰: 고친 `e4e26ddff5`를 같은 에이전트 네 개가 다시 보고 모두 승인했으며, 앞선 지적은 모두 해결됐습니다. 새 MEDIUM 3건과 LOW 5건에 따라 머리말의 승인 범위, 멈출 조건과 한계, 가이드의 확인받는 방법과 명령, major의 화면 비교를 고쳤습니다. 이 마지막 수정은 에이전트가 다시 보지 않았습니다.
- 이전 문제: PR 기록에 갱신 전후의 JS와 CSS 크기를 더하고, 배포 Runbook이 다른 검사를 안내하던 문장을 고쳤습니다.

##### Blockers and Decisions

- 승인: 정책을 바꾸는 일이라 초안에서 멈췄고, 운영자가 2026-12-24에 Spec과 Plan을 승인한 뒤 고쳤습니다.
- 문구: 리뷰에서 나온 배포본 확인과 면제 범위는 승인받은 Spec 1.0.0에 없던 내용이라 Spec과 Plan을 1.1.0으로 올렸고, 재리뷰 뒤 문구를 다듬어 1.1.1이 됐습니다. 기다리지 않는다는 기준과 수용 기준 세 개는 그대로입니다. 운영자가 2026-12-24에 1.1.1을 승인했고, 1.1.2는 그 승인을 적은 것뿐입니다. 생애주기 정책은 이때 `in-review`로 돌리게 하지만, 그러면 이미 시작한 Task의 상태와 맞지 않아 `approved`로 두고 승인받은 버전을 머리말에 적고 확인을 기다렸습니다.
- 순서: 버전 PR #181이 뒤처지지 않도록 0.10.8 릴리스를 기다렸습니다. 릴리스가 끝나 `dev`의 `dd31ebf2b0`을 이 브랜치에 반영했습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                | Work Unit                   | Method      | Input                                                             | Tool and Config | Command                                                                                        | Exit | Result | Location                                                                                    | Required | Resolves                   |
| -------------------------- | ------------------------------------------------------- | --------------------------- | ----------- | ----------------------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------- | ---- | ------ | ------------------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0008-TSK-0001-EV-0001 | SPEC-0008-AC-0001, SPEC-0008-AC-0002, SPEC-0008-AC-0003 | SPEC-0008-PLAN-0001-WU-0001 | automated   | `7b705872fd`의 유지보수 정책, SDLC, 품질 정책                     | grep            | `grep -c '@buenhyden'` (세 파일 모두 0건, 고치기 전 상태)                                      | 1    | FAIL   | [0001-maintenance.md](../../../00.workspace/06.maintenance/0001-maintenance.md)             | true     | none                       |
| SPEC-0008-TSK-0001-EV-0002 | SPEC-0008-AC-0001, SPEC-0008-AC-0002, SPEC-0008-AC-0003 | SPEC-0008-PLAN-0001-WU-0001 | automated   | `dd31ebf2b0`와 커밋 전 작업 트리의 유지보수 정책, SDLC, 품질 정책 | grep            | `grep -c '@buenhyden'` (세 파일 모두 1건 이상)                                                 | 0    | PASS   | [0001-maintenance.md](../../../00.workspace/06.maintenance/0001-maintenance.md)             | true     | SPEC-0008-TSK-0001-EV-0001 |
| SPEC-0008-TSK-0001-EV-0003 | SPEC-0008-AC-0001, SPEC-0008-AC-0002, SPEC-0008-AC-0003 | SPEC-0008-PLAN-0001-WU-0001 | automated   | `dd31ebf2b0`와 커밋 전 작업 트리의 `docs/`                        | Stage 99 검사기 | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-metadata-revision.mjs --staged`    | 0    | PASS   | [0001-sdlc.md](../../../00.workspace/03.process/0001-sdlc.md)                               | true     | none                       |
| SPEC-0008-TSK-0001-EV-0004 | SPEC-0008-AC-0003                                       | SPEC-0008-PLAN-0001-WU-0002 | automated   | `dd31ebf2b0`와 커밋 전 작업 트리의 `docs/`                        | Stage 99 검사기 | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-metadata-revision.mjs --staged`    | 0    | PASS   | [0001-design-system-usage.md](../../../05.operations/01.guides/0001-design-system-usage.md) | true     | none                       |
| SPEC-0008-TSK-0001-EV-0005 | SPEC-0008-AC-0003                                       | SPEC-0008-PLAN-0001-WU-0002 | observation | `9f206b7c88`의 `package-lock.json`과 디자인 시스템 릴리스 3.2.0   | gh, openssl     | `gh release download v3.2.0`, `openssl dgst -sha512` (첨부된 두 파일의 해시가 lockfile과 같음) | 0    | PASS   | [0001-design-system-usage.md](../../../05.operations/01.guides/0001-design-system-usage.md) | true     | none                       |
| SPEC-0008-TSK-0001-EV-0006 | SPEC-0008-AC-0001, SPEC-0008-AC-0002, SPEC-0008-AC-0003 | SPEC-0008-PLAN-0001-WU-0001 | automated   | `9f206b7c88`과 리뷰 지적을 고친 작업 트리의 `docs/`               | Stage 99 검사기 | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-metadata-revision.mjs --staged`    | 0    | PASS   | [0001-maintenance.md](../../../00.workspace/06.maintenance/0001-maintenance.md)             | true     | none                       |
| SPEC-0008-TSK-0001-EV-0007 | SPEC-0008-AC-0001, SPEC-0008-AC-0002, SPEC-0008-AC-0003 | SPEC-0008-PLAN-0001-WU-0001 | automated   | `e4e26ddff5`와 재리뷰 지적을 고친 작업 트리의 `docs/`             | Stage 99 검사기 | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-metadata-revision.mjs --staged`    | 0    | PASS   | [0001-maintenance.md](../../../00.workspace/06.maintenance/0001-maintenance.md)             | true     | none                       |

##### Resolution Links

`EV-0001`은 고치기 전에 자사 패키지의 기준이 없음을 확인한 결과이고, `EV-0002`는 정책을 고친 뒤 같은 명령을 실행한 결과입니다. 이 명령은 기준이 있는지만 보므로 문장이 서로 맞는지는 리뷰에서 확인합니다. `EV-0005`는 새 절차의 해시 비교가 실제로 되는지 이미 쓰고 있는 버전으로 시험한 결과입니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent | Acceptance | Evidence                                                                                                                                                               | Decision                                                                                          | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0008-AC-0001 | accept | accepted   | SPEC-0008-TSK-0001-EV-0002, SPEC-0008-TSK-0001-EV-0003, SPEC-0008-TSK-0001-EV-0006, SPEC-0008-TSK-0001-EV-0007                                                         | operator 2026-12-24: "SPEC-0008의 기준 AC-0001~AC-0003과 SPEC-0006의 기준 AC-0001~AC-0005를 수용" | operator    | SPEC-0008-TSK-0001 | none          |
| SPEC-0008-AC-0002 | accept | accepted   | SPEC-0008-TSK-0001-EV-0002, SPEC-0008-TSK-0001-EV-0003, SPEC-0008-TSK-0001-EV-0006, SPEC-0008-TSK-0001-EV-0007                                                         | operator 2026-12-24: "SPEC-0008의 기준 AC-0001~AC-0003과 SPEC-0006의 기준 AC-0001~AC-0005를 수용" | operator    | SPEC-0008-TSK-0001 | none          |
| SPEC-0008-AC-0003 | accept | accepted   | SPEC-0008-TSK-0001-EV-0002, SPEC-0008-TSK-0001-EV-0003, SPEC-0008-TSK-0001-EV-0004, SPEC-0008-TSK-0001-EV-0005, SPEC-0008-TSK-0001-EV-0006, SPEC-0008-TSK-0001-EV-0007 | operator 2026-12-24: "SPEC-0008의 기준 AC-0001~AC-0003과 SPEC-0006의 기준 AC-0001~AC-0005를 수용" | operator    | SPEC-0008-TSK-0001 | none          |

##### Remaining Conditions

운영자가 2026-12-24에 SPEC-0008-AC-0001부터 SPEC-0008-AC-0003까지 수용했습니다. 이 행은 PR #183이 병합될 때 효력이 생깁니다. 갱신 절차 전체는 아직 실행해 보지 않았고, 다음 디자인 시스템 갱신에서 처음 실행합니다. 이 사실은 수용 전에 운영자에게 보고했습니다.

#### Handoff

##### Promotion Receipt

| Meaning                                                            | Owner                                                                   | Disposition | Target        | Consumer Update                                                                    | Verification            | Accepted By | Residual                       |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------- | ----------- | ------------- | ---------------------------------------------------------------------------------- | ----------------------- | ----------- | ------------------------------ |
| 자사 패키지 둘만 기다리지 않고 올리고, 쓰기 전에 배포본을 확인한다 | [WS-MNT-0001](../../../00.workspace/06.maintenance/0001-maintenance.md) | promoted    | `WS-MNT-0001` | [GDE-0001](../../../05.operations/01.guides/0001-design-system-usage.md), RUN-0003 | `npm run validate:docs` | operator    | 다음 갱신에서 절차를 처음 실행 |
| 자사 패키지의 patch와 minor는 PR 기록으로 충분하다                 | [WS-PRC-0001](../../../00.workspace/03.process/0001-sdlc.md)            | promoted    | `WS-PRC-0001` | GDE-0001                                                                           | `npm run validate:docs` | operator    | none                           |
| 자사 패키지 갱신은 브라우저 테스트까지 통과해야 한다               | [품질 정책](../../../00.workspace/04.quality/0002-quality.md)           | promoted    | `WS-QUA-0002` | GDE-0001, RUN-0003                                                                 | `npm run validate:docs` | operator    | none                           |

##### Next Owner

없습니다. 패키지는 퇴역을 기다립니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0008-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0008](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
