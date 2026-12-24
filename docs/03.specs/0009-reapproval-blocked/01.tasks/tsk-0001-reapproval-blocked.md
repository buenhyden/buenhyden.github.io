---
title: "재승인을 기다리는 Task의 상태 실행"
version: "0.2.0"
type: "sdlc/task"
status: "in-progress"
owner: "doc-governor"
updated: "2026-12-24"
artifact_id: "SPEC-0009-TSK-0001"
parent_ids: ["SPEC-0009-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request on 2026-12-24: A 방식의 SPEC-0009 초안(Spec, Plan, Task)을 최신 dev에서 만든 새 feature/* 브랜치에 작성"
---

# 재승인을 기다리는 Task의 상태 실행

## 문서 개요

### 목적과 독자

SPEC-0009의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

두 작업 단위의 유일한 실행 기록입니다. 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `1488a081f5` (`dev`)
- 근거: 운영자의 2026-12-24 요청 "A 방식의 SPEC-0009 초안(Spec, Plan, Task)을 최신 dev에서 만든 새 feature/* 브랜치에 작성". 이 요청은 초안 작성의 근거입니다.
- 승인: 운영자의 2026-12-24 지시 "SPEC-0009의 Spec과 Plan을 승인한 것으로 기록하고, feature/reapproval-blocked 브랜치에서 WU-0001과 WU-0002를 구현해 검증한 뒤 로컬 커밋"

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0009-PLAN-0001-WU-0001`과 `SPEC-0009-PLAN-0001-WU-0002`를 수행해 SPEC-0009의 기준 세 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 생애주기 정책, SDLC, Registry, 검사기를 읽고, 임시 스크립트로 Spec과 Plan의 상태마다 검사기가 어떤 Task를 받아들이는지 확인했습니다. 이때는 아무것도 고치지 않았습니다.
- `WU-0001`: 단위 테스트를 먼저 넣어 실패를 확인하고, 상태 규칙을 `needsParentApproval` 한 함수로 모아 검사기 두 곳이 함께 쓰게 했습니다. Registry에 `ready`에서 `blocked`로 가는 전이를 더했습니다.
- `WU-0002`: 생애주기 정책에 재승인 동안의 상태와 순서를, `docs/03.specs/AGENTS.md`에 Task의 상태 순서를 적었습니다.

##### Blockers and Decisions

- 승인: 정책과 검사기를 바꾸는 일이라 Spec과 Plan의 승인을 받은 뒤 시작했습니다.
- 한계: 검사기는 한 시점의 상태만 봅니다. 그래서 재승인을 기다리는 동안 마지막이 아닌 Task를 `completed`로 바꾸거나, 승인받은 적 없는 `in-review` 문서 아래에 `blocked` Task를 두어도 잡지 못합니다. 정책으로 금지하고 리뷰에서 봅니다. 마지막 Task의 종료는 검사기가 막습니다.
- 범위: 먼저 끝난 `completed` Task와 시작하지 않은 `ready` Task도 같은 충돌에 걸려 함께 다룹니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                             | Work Unit                   | Method    | Input                                            | Tool and Config                  | Command                                                                                        | Exit | Result | Location                                                                                  | Required | Resolves                   |
| -------------------------- | ------------------------------------ | --------------------------- | --------- | ------------------------------------------------ | -------------------------------- | ---------------------------------------------------------------------------------------------- | ---- | ------ | ----------------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0009-TSK-0001-EV-0001 | SPEC-0009-AC-0001, SPEC-0009-AC-0002 | SPEC-0009-PLAN-0001-WU-0001 | automated | `1488a081f5`의 검사기와 Registry                 | Node.js                          | `node .workspace/spec9-probe.mjs` (임시 스크립트, Spec의 상태 표와 7곳이 다름, 고치기 전 상태) | 1    | FAIL   | [package-coherence.mjs](../../../../scripts/lib/docs/package-coherence.mjs)               | true     | none                       |
| SPEC-0009-TSK-0001-EV-0002 | SPEC-0009-AC-0001, SPEC-0009-AC-0002 | SPEC-0009-PLAN-0001-WU-0001 | automated | `1488a081f5`와 새 테스트만 더한 작업 트리        | Vitest 5.1.2                     | `npx vitest run tests/unit/package-coherence.unit.test.ts` (11개 중 4개 실패)                  | 1    | FAIL   | [package-coherence.unit.test.ts](../../../../tests/unit/package-coherence.unit.test.ts)   | true     | none                       |
| SPEC-0009-TSK-0001-EV-0003 | SPEC-0009-AC-0001, SPEC-0009-AC-0002 | SPEC-0009-PLAN-0001-WU-0001 | automated | `1488a081f5`와 검사기, Registry를 고친 작업 트리 | Node.js                          | `node .workspace/spec9-probe.mjs` (다른 곳 없음)                                               | 0    | PASS   | [package-coherence.mjs](../../../../scripts/lib/docs/package-coherence.mjs)               | true     | SPEC-0009-TSK-0001-EV-0001 |
| SPEC-0009-TSK-0001-EV-0004 | SPEC-0009-AC-0001, SPEC-0009-AC-0002 | SPEC-0009-PLAN-0001-WU-0001 | automated | `1488a081f5`와 검사기, Registry를 고친 작업 트리 | Vitest 5.1.2, ESLint, TypeScript | `npm run test:unit` (86개 통과), `npm run lint`, `npm run typecheck`                           | 0    | PASS   | [package-coherence.unit.test.ts](../../../../tests/unit/package-coherence.unit.test.ts)   | true     | SPEC-0009-TSK-0001-EV-0002 |
| SPEC-0009-TSK-0001-EV-0005 | SPEC-0009-AC-0003                    | SPEC-0009-PLAN-0001-WU-0002 | automated | `1488a081f5`와 정책을 고친 작업 트리의 `docs/`   | Stage 99 검사기, Node.js         | `npm run validate:docs`, `validate-cross-links.mjs`, `audit-package-coherence.mjs --check`     | 0    | PASS   | [0002-document-lifecycle.md](../../../00.workspace/03.process/0002-document-lifecycle.md) | true     | none                       |

##### Resolution Links

`EV-0003`은 `EV-0001`과 같은 스크립트를, `EV-0004`는 `EV-0002`의 테스트를 포함한 단위 테스트를 고친 뒤 실행한 결과입니다. `EV-0001`에서 다른 7곳은 `in-review` 아래의 `blocked`(3곳), 먼저 끝난 Task와 `blocked`의
조합(3곳), `ready`에서 `blocked`로 가는 전이(1곳)입니다. 임시 스크립트는 커밋하지 않으며 단위 테스트가 대신합니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | -------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0009-AC-0001 | undecided | pending    | none     | none     | none        | SPEC-0009-TSK-0001 | none          |
| SPEC-0009-AC-0002 | undecided | pending    | none     | none     | none        | SPEC-0009-TSK-0001 | none          |
| SPEC-0009-AC-0003 | undecided | pending    | none     | none     | none        | SPEC-0009-TSK-0001 | none          |

##### Remaining Conditions

네 분야 리뷰, 운영자의 최종 diff 검토, 기준의 수용이 남아 있습니다.

#### Handoff

##### Promotion Receipt

아직 없습니다. 운영자가 기준을 수용하면 이 자리에 이전 표를 씁니다.

##### Next Owner

운영자가 리뷰 결과를 보고 기준의 수용을 정합니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0009-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0009](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
