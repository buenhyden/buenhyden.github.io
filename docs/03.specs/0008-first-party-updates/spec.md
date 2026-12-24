---
title: "자사 패키지 갱신 기준"
version: "1.1.2"
type: "sdlc/spec"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0008"
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request on 2026-12-24: 요청사항에서 미구현/미완료된 작업이 있는지 검토해서 이어서 계속 진행한다; versions 1.0.0 and 1.1.1 approved by the operator on 2026-12-24; 1.1.2 only records that approval"
---

# 자사 패키지 갱신 기준

## 문서 개요

### 목적과 독자

디자인 시스템처럼 운영자가 직접 만드는 패키지를 언제, 어떤 기록과 검사로 올리는지 정하는 변경의 계약과
수용 기준입니다. 운영자, 갱신을 하는 에이전트, 리뷰어가 읽습니다.

### 책임과 적용 범위

`@buenhyden/design-system`과 `@buenhyden/design-tokens`의 갱신만 다룹니다. 다른 npm 패키지와 GitHub Actions의
기준, 리뷰 등급, 병합과 배포의 승인은 바꾸지 않습니다.

## 내용 계약

### 입력과 전제

다음은 이 변경을 하기 전의 상태입니다.

- [유지보수 정책](../../00.workspace/06.maintenance/0001-maintenance.md)은 patch와 minor를 나온 지 7일 뒤, major를 14일 뒤에 올리도록 정합니다. 자사 패키지의 예외가 없습니다.
- [SDLC](../../00.workspace/03.process/0001-sdlc.md)는 동작이 바뀌지 않는 의존성 갱신만 Spec을 면제합니다. 디자인 시스템의 새 버전은 대개 화면을 조금 바꿉니다.
- 3.1.0은 나온 날에 Spec 없이 올렸고, 3.2.0은 PR #180에서 운영자가 두 규칙의 예외로 승인했습니다. 기준이 없으면 버전마다 예외를 다시 물어야 합니다.
- [품질 정책](../../00.workspace/04.quality/0002-quality.md)의 의존성 갱신 검사에는 브라우저 테스트가 없습니다. [GDE-0001](../../05.operations/01.guides/0001-design-system-usage.md)의 갱신 절차에는 있습니다.

### 본문과 규칙

#### Overview

Persistence: flow-forward-with-history. 오래 남을 의미는 완료 전에 현재 소유 문서로 옮깁니다.

##### Goal

자사 패키지의 patch와 minor는 기다리지 않고 Spec 없이 올리되, 화면이 바뀐 내용을 PR에 남기고 브라우저 검사로 확인합니다.
대기 기간은 남이 배포한 결함이나 악성 버전을 거르려는 것입니다. 자사 패키지는 같은 운영자가 배포하므로 이득이 작고,
이미 전달한 결함의 수정이 늦어지는 비용이 더 큽니다.

lockfile의 해시는 받은 파일의 값을 기록할 뿐이고 PR diff에는 패키지의 내용이 보이지 않습니다. 그래서 패키지 배포 토큰만
탈취된 경우를 알아낼 수 있게, 쓰기 전에 배포본의 해시를 릴리스에 첨부된 파일과 비교하고 이전 버전과 달라진 내용을 읽습니다.

다음은 범위 밖입니다.

- 운영자의 계정이나 디자인 시스템의 릴리스 workflow가 탈취되어 릴리스까지 위조되는 경우는 다루지 않습니다. 해시가 서로 같아 알아낼 수 없고, 달라진 내용을 읽어도 숨긴 코드는 놓칠 수 있습니다.
- Dependabot 설정은 바꾸지 않습니다. 지금도 자사 패키지를 갱신하지 않습니다.
- 디자인 시스템 저장소의 배포 절차는 다루지 않습니다.

#### Behavior Contract

##### Inputs and Outputs

| 갱신            | 대기 | 기록                                                                                                        | 검사                                                           |
| --------------- | ---- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| patch, minor    | 없음 | PR 본문: 바뀐 화면과 동작, 지운 우회 코드, 남긴 우회 코드와 그 이유, 배포본 확인 결과, 전후의 JS와 CSS 크기 | 의존성 갱신 검사와 `test:e2e`, 배포본 확인, 운영 화면과의 비교 |
| major           | 없음 | Spec, Plan, Task. 패키지의 `MIGRATION_NOTES.json`을 먼저 읽음                                               | patch, minor의 검사와 Spec이 고른 검사                         |
| 다른 npm 패키지 | 기존 | 기존                                                                                                        | 기존                                                           |

- 대기 면제는 두 패키지에만 적용합니다. 갱신이 새로 들여오거나 올리는 다른 패키지에는 7일과 14일이 그대로 적용됩니다.
- patch나 minor라도 주소, 콘텐츠, 저장된 값이 바뀌거나, 패키지에서 온 것이 아닌 새 동작을 사이트에 더하면 Spec이 필요합니다.
- 새 버전에 맞춰 토큰과 부품으로 바꾸고, 새 라벨을 번역하고, 필요 없어진 우회 코드를 지우는 것은 갱신의 일부로 봅니다.

##### Failure Behavior

- 필수 검사가 실패하면 병합하지 않습니다. 원인이 패키지에 있으면 사이트에서 덮어쓰지 않고 `buenhyden/hy.design-system`에 이슈를 등록하고 이전 버전을 유지합니다.
- 배포본의 해시가 릴리스와 다르거나 달라진 내용을 설명할 수 없으면 갱신을 멈춥니다.
- Spec이 필요한지 분명하지 않으면 Spec을 씁니다.

#### Acceptance Criteria

##### Criteria

| Criterion         | Outcome                                                                                                     | Required |
| ----------------- | ----------------------------------------------------------------------------------------------------------- | -------- |
| SPEC-0008-AC-0001 | 유지보수 정책이 자사 패키지는 기다리지 않는다고 정하고, 다른 패키지의 7일과 14일은 그대로다                 | yes      |
| SPEC-0008-AC-0002 | SDLC의 변경 종류 표가 자사 패키지의 patch와 minor에 필요한 기록을 정하고, Spec이 필요한 경우를 구분한다     | yes      |
| SPEC-0008-AC-0003 | 품질 정책이 자사 패키지 갱신에 `test:e2e`를 요구하고, GDE-0001이 기준을 다시 쓰지 않고 이 정책들을 가리킨다 | yes      |

##### Verification Strategy

| Check ID           | Guarantee                             | Input   | Trust Boundary | Required When | Evidence                                                                                    |
| ------------------ | ------------------------------------- | ------- | -------------- | ------------- | ------------------------------------------------------------------------------------------- |
| SPEC-0008-CHK-0001 | 문서 형식, 링크, 개정 정보가 맞다     | `docs/` | 로컬, CI       | PR 전         | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-metadata-revision.mjs --staged` |
| SPEC-0008-CHK-0002 | 네 문서의 기준이 서로 어긋나지 않는다 | `docs/` | 리뷰           | 병합 전       | 읽기 전용 에이전트 리뷰와 운영자의 최종 diff 검토                                           |

## 적용과 확인

### 적용 방법

[Plan](plan.md)의 작업 단위로 고치고 결과는 [Task](01.tasks/tsk-0001-first-party-updates.md)에 기록합니다.

### 확인 기준

필수 기준마다 Task에 `PASS` 증거가 있어야 합니다. 수용은 운영자가 결정합니다.

## 관계와 출처

### 관련 문서

- `defines`: [유지보수 정책](../../00.workspace/06.maintenance/0001-maintenance.md) — 자사 패키지의 대기 기간
- `defines`: [SDLC](../../00.workspace/03.process/0001-sdlc.md) — 자사 패키지 갱신에 필요한 기록
- `defines`: [품질 정책](../../00.workspace/04.quality/0002-quality.md) — 자사 패키지 갱신의 검사

### 외부 근거

외부 자료를 따르지 않습니다. 버전이 나온 날은 `buenhyden/hy.design-system`의 릴리스에서 확인했습니다.
