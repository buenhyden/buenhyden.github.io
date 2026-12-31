---
title: "문서 절차의 빈칸 정리 계획"
version: "1.0.0"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-31"
artifact_id: "SPEC-0015-PLAN-0001"
parent_ids: ["SPEC-0015"]
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Approved by the operator on 2026-12-31: SPEC-0015의 Spec과 Plan을 승인된 것으로 기록하고 로컬 브랜치에서 고치고 커밋"
---

# 문서 절차의 빈칸 정리 계획

## 문서 개요

### 목적과 독자

[SPEC-0015](spec.md)를 구현하고 확인하는 순서입니다. 고치는 사람과 리뷰어가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 최신 커밋 위에서 작업합니다. 이 계획은 어떤 행동도 승인하지 않습니다. 푸시, PR, 병합은 운영자의 승인을 따로 받습니다.

### 본문과 규칙

#### Overview

##### Constraints

- 새 의존성, 새 문서 단계, 새 검사 파일은 없습니다.
- 권한과 승인의 문장을 바꾸므로 품질 정책의 High 등급입니다. 운영자가 최종 diff를 봅니다.
- 역할의 쓰기 범위는 Spec의 표에 있는 것만 넓힙니다.
- 문장을 더할 때마다 같은 뜻의 옛 문장이 남았는지 찾아 지웁니다.

#### Dependencies

##### Shared Resources

- `doc-governor`와 `architect` 역할은 번호 4, 5, 9, 15가 함께 고칩니다. 작업 단위 하나에서 한 번에 고칩니다.
- `W/03.process/0002-document-lifecycle.md`와 `W/04.quality/0003-approval.md`는 여러 번호가 함께 고칩니다. 한 커밋에서 한 번만 판본을 올립니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                  | Depends On                                                                            | Owner                                                             | Write Scope                                                                                | Acceptance                           | Checks                                                     |
| --------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------ | ---------------------------------------------------------- |
| SPEC-0015-PLAN-0001-WU-0001 | 지운 번호를 지키는 검사가 종료 목록을 읽고, Stage 98을 보는 코드가 없다  | none                                                                                  | [SPEC-0015-TSK-0001](01.tasks/tsk-0001-sdlc-walkthrough-fixes.md) | `scripts/lib/docs/**`, `scripts/validation/**`, `tests/unit/**`, `docs/03.specs/README.md` | SPEC-0015-AC-0002, SPEC-0015-AC-0003 | SPEC-0015-PLAN-0001-CHK-0001, SPEC-0015-PLAN-0001-CHK-0002 |
| SPEC-0015-PLAN-0001-WU-0002 | 정책, 단계별 안내, 운영 절차, 양식이 Spec의 두 표와 같다                 | none                                                                                  | [SPEC-0015-TSK-0001](01.tasks/tsk-0001-sdlc-walkthrough-fixes.md) | `docs/**`                                                                                  | SPEC-0015-AC-0001                    | SPEC-0015-PLAN-0001-CHK-0001                               |
| SPEC-0015-PLAN-0001-WU-0003 | 역할 문서와 공급자별 역할 파일이 Spec의 두 표와 같다                     | SPEC-0015-PLAN-0001-WU-0002                                                           | [SPEC-0015-TSK-0001](01.tasks/tsk-0001-sdlc-walkthrough-fixes.md) | `.agents/**`, `.claude/agents/**`, `.codex/agents/**`                                      | SPEC-0015-AC-0001, SPEC-0015-AC-0004 | SPEC-0015-PLAN-0001-CHK-0001, SPEC-0015-PLAN-0001-CHK-0003 |
| SPEC-0015-PLAN-0001-WU-0004 | 여섯 가지 일을 다시 따라간 보고가 있고, 나온 것을 고쳤거나 이유를 적었다 | SPEC-0015-PLAN-0001-WU-0001, SPEC-0015-PLAN-0001-WU-0002, SPEC-0015-PLAN-0001-WU-0003 | [SPEC-0015-TSK-0001](01.tasks/tsk-0001-sdlc-walkthrough-fixes.md) | 앞 단위의 경로                                                                             | SPEC-0015-AC-0005                    | SPEC-0015-PLAN-0001-CHK-0004                               |

##### Dependency Edges

- 검사와 정책은 서로 기다리지 않습니다. 역할은 정책의 문장을 가리키므로 정책 다음입니다. 다시 따라가기는 모두 고친 다음입니다.
- 한 PR로 올립니다. 되돌릴 때는 그 PR을 revert합니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                             | Input                             | Trust Boundary | Required When | Evidence                                                                         |
| ---------------------------- | ----------------------------------------------------- | --------------------------------- | -------------- | ------------- | -------------------------------------------------------------------------------- |
| SPEC-0015-PLAN-0001-CHK-0001 | 문서의 형식, 상태, 링크, 색인이 맞다                  | `docs/`, `.agents/`               | 로컬, CI       | PR 전         | `npm run validate:docs`, `npm run format:check`                                  |
| SPEC-0015-PLAN-0001-CHK-0002 | 지운 번호와 링크 방향의 검사가 맞게 거부하고 통과한다 | 시험용 문서와 지금 문서           | 로컬, CI       | PR 전         | 먼저 실패하는 테스트, `npm run test:unit`, `npm run lint`                        |
| SPEC-0015-PLAN-0001-CHK-0003 | 역할 파일과 쓰기 범위가 맞다                          | `.agents/`, `.claude/`, `.codex/` | 로컬, CI       | PR 전         | `node scripts/validation/validate-agent-imports.mjs`, `npm run test:integration` |
| SPEC-0015-PLAN-0001-CHK-0004 | 읽는 사람이 막히거나 추측하지 않는다                  | 고친 문서만                       | 로컬           | PR 전         | 고친 문서를 쓰지 않은 읽기 전용 에이전트의 보고                                  |
| SPEC-0015-PLAN-0001-CHK-0005 | 권한과 승인의 뜻이 운영자의 의도와 같다               | 최종 diff                         | 운영자         | 병합 전       | 검토한 커밋을 적은 PR 댓글                                                       |

##### Evidence Plan

커밋 전에 문서 검사와 관련 테스트를, 푸시 전에 다시 따라가기를 한 번 합니다. PR에서는 CI의 결과를 씁니다. 고친 문장의 전과 후를 운영자에게 표로 보여 줍니다.

#### Promotion Map

##### Durable Owners

| Meaning                                            | Owner                                                                          | Verification            |
| -------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------- |
| 묶음이 필요한 변경과 필요 없는 변경                | [SDLC](../../00.workspace/03.process/0001-sdlc.md)                             | `npm run validate:docs` |
| 문서의 승인자, High 변경의 `dev` 병합 조건         | [승인 정책](../../00.workspace/04.quality/0003-approval.md)                    | `npm run validate:docs` |
| 다시 검토하는 범위, 조사 자료와 묶음을 지우는 시점 | [문서 수명주기 정책](../../00.workspace/03.process/0002-document-lifecycle.md) | `npm run validate:docs` |
| 역할이 쓰는 경로와 멈추는 조건                     | [역할 안내](../../../.agents/roles/README.md)                                  | `npm run validate:docs` |
| 사고의 기준과 선언하는 사람                        | [배포 절차](../../05.operations/03.runbooks/0003-deploy.md)                    | `npm run validate:docs` |

##### Consumer Updates

역할 문서를 바꾸면 공급자별 역할 파일을 함께 만듭니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

Spec과 Plan의 승인을 받은 뒤 작업 단위의 순서대로 진행합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고, 다시 따라간 보고와 운영자의 검토가 Task와 PR에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0015](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
