---
title: "설계의 자리와 문서 형식 통일 계획"
version: "1.0.0"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-31"
artifact_id: "SPEC-0016-PLAN-0001"
parent_ids: ["SPEC-0016"]
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Approved by the operator on 2026-12-31: SPEC-0016의 Spec과 Plan을 승인된 것으로 기록하고, Plan에 적힌 파일 삭제를 포함해 그 내용대로 로컬 브랜치 docs/design-home에서 고치고 커밋"
---

# 설계의 자리와 문서 형식 통일 계획

## 문서 개요

### 목적과 독자

[SPEC-0016](spec.md)을 구현하고 확인하는 순서입니다. 고치는 사람과 리뷰어가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 최신 커밋 위에서 작업합니다. 이 계획은 푸시, PR, 병합을 승인하지 않습니다. 이 계획의 승인은 아래에 적은 삭제를 승인합니다.

### 본문과 규칙

#### Overview

##### Constraints

- 새 의존성은 없습니다. 새 파일은 `design.template.md`, 결정 기록 하나, 필요한 테스트뿐입니다.
- 권한과 승인 순서의 문장을 바꾸므로 품질 정책의 High 등급입니다. 운영자가 최종 diff를 봅니다.
- 지우는 것은 `docs/02.architecture/`의 안내 파일 5개와 양식 `product-architecture-description.template.md`, `product-architecture-decision.template.md`입니다. 본문이 있는 설계는 없습니다.
- 이미 있는 문서 17개의 번역은 하지 않습니다.

#### Dependencies

##### Shared Resources

- `docs/99.templates/registry.json`은 앞의 세 단위가 함께 고칩니다. 한 단위씩 고치고 커밋합니다.
- 문서 정책과 수명주기 정책은 모든 단위가 함께 고칩니다.
- 시작하기 전에 공통 기준이 바뀌었는지 확인하고 결과를 Task에 적습니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                                                      | Depends On                                                                            | Owner                                                                    | Write Scope                                                                                                                                              | Acceptance                           | Checks                                                                                   |
| --------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------- |
| SPEC-0016-PLAN-0001-WU-0001 | `design.md`의 양식과 검사가 있고, Spec 양식이 `Design` 답을 요구한다                         | none                                                                                  | [SPEC-0016-TSK-0001](01.tasks/tsk-0001-design-home-and-document-form.md) | `docs/99.templates/**`, `scripts/lib/docs/**`, `scripts/validation/**`, `tests/unit/**`                                                                  | SPEC-0016-AC-0002                    | SPEC-0016-PLAN-0001-CHK-0001, SPEC-0016-PLAN-0001-CHK-0002                               |
| SPEC-0016-PLAN-0001-WU-0002 | `docs/02.architecture/`가 없고, 정책, 안내, 역할, 검사, CI가 새 자리를 말한다                | SPEC-0016-PLAN-0001-WU-0001                                                           | [SPEC-0016-TSK-0001](01.tasks/tsk-0001-design-home-and-document-form.md) | `docs/**`, `.agents/**`, `.claude/agents/**`, `.codex/agents/**`, `scripts/lib/**`, `scripts/validation/**`, `tests/unit/**`, `.github/workflows/ci.yml` | SPEC-0016-AC-0001                    | SPEC-0016-PLAN-0001-CHK-0001, SPEC-0016-PLAN-0001-CHK-0002, SPEC-0016-PLAN-0001-CHK-0003 |
| SPEC-0016-PLAN-0001-WU-0003 | 상태가 Spec의 표와 같고 결정 기록 5개가 `active`다                                           | SPEC-0016-PLAN-0001-WU-0002                                                           | [SPEC-0016-TSK-0001](01.tasks/tsk-0001-design-home-and-document-form.md) | `docs/**`, `tests/unit/**`                                                                                                                               | SPEC-0016-AC-0004                    | SPEC-0016-PLAN-0001-CHK-0001                                                             |
| SPEC-0016-PLAN-0001-WU-0004 | 언어와 형식의 규칙이 한곳에 있고, 양식의 안내가 문서의 언어이며, 두 역할이 Task에 쓸 수 있다 | SPEC-0016-PLAN-0001-WU-0002                                                           | [SPEC-0016-TSK-0001](01.tasks/tsk-0001-design-home-and-document-form.md) | `docs/**`, `.agents/**`, `.claude/agents/**`, `.codex/agents/**`, `scripts/lib/docs/**`, `tests/unit/**`                                                 | SPEC-0016-AC-0003, SPEC-0016-AC-0005 | SPEC-0016-PLAN-0001-CHK-0001, SPEC-0016-PLAN-0001-CHK-0002, SPEC-0016-PLAN-0001-CHK-0003 |
| SPEC-0016-PLAN-0001-WU-0005 | 두 변경을 따라간 보고가 있고, 나온 것을 고쳤거나 이유를 적었다                               | SPEC-0016-PLAN-0001-WU-0002, SPEC-0016-PLAN-0001-WU-0003, SPEC-0016-PLAN-0001-WU-0004 | [SPEC-0016-TSK-0001](01.tasks/tsk-0001-design-home-and-document-form.md) | 앞 단위의 경로                                                                                                                                           | SPEC-0016-AC-0006                    | SPEC-0016-PLAN-0001-CHK-0004                                                             |

##### Dependency Edges

- 새 자리를 먼저 만들고 옛 폴더를 지웁니다. 검사를 문서보다 먼저 고칩니다.
- 상태는 더하기, 문서 옮기기, 지우기의 순서로 커밋 세 개로 나눕니다.
- 모든 커밋을 PR 하나로 올립니다. 되돌릴 때는 그 PR을 revert합니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                             | Input                                         | Trust Boundary | Required When | Evidence                                                                           |
| ---------------------------- | ----------------------------------------------------- | --------------------------------------------- | -------------- | ------------- | ---------------------------------------------------------------------------------- |
| SPEC-0016-PLAN-0001-CHK-0001 | 문서의 형식, 상태, 링크, 색인이 맞다                  | `docs/`, `.agents/`                           | 로컬, CI       | 커밋 전       | CI 문서 검사의 모든 명령, `npm run validate:docs`, `npm run format:check`          |
| SPEC-0016-PLAN-0001-CHK-0002 | 묶음, 번호, 양식 언어의 검사가 맞게 거부하고 통과한다 | 시험용 문서와 지금 문서                       | 로컬, CI       | 커밋 전       | 먼저 실패하는 테스트, `npm run test:unit`, `npm run lint`                          |
| SPEC-0016-PLAN-0001-CHK-0003 | 역할 파일, 쓰기 범위, CI 설정이 맞다                  | `.agents/`, `.claude/`, `.codex/`, `.github/` | 로컬, CI       | PR 전         | `validate-agent-imports.mjs`, `npm run test:integration`, `npm run test:workflows` |
| SPEC-0016-PLAN-0001-CHK-0004 | 읽는 사람이 막히거나 추측하지 않는다                  | 고친 문서만                                   | 로컬           | PR 전         | 고친 문서를 쓰지 않은 읽기 전용 에이전트의 보고                                    |
| SPEC-0016-PLAN-0001-CHK-0005 | 규칙의 뜻이 운영자의 의도와 같다                      | 최종 diff                                     | 운영자         | 병합 전       | 검토한 커밋을 적은 PR 댓글                                                         |

##### Evidence Plan

단위마다 관련 테스트를, 푸시 전에 전체 검사를 한 번 합니다. PR에서는 CI의 결과를 씁니다. 바뀐 문장의 전과 후를 운영자에게 표로 보여 줍니다.

#### Promotion Map

##### Durable Owners

| Meaning                                | Owner                                                                                | Verification            |
| -------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------- |
| 설계가 필요한 때와 설계의 자리         | [아키텍처 정책](../../00.workspace/03.process/0005-architecture.md)                  | `npm run validate:docs` |
| 설계의 승인 순서, 옮기기, 문서의 상태  | [문서 수명주기 정책](../../00.workspace/03.process/0002-document-lifecycle.md)       | `npm run validate:docs` |
| 언어, 작성 형식, 그림, `lifecycle` 칸  | [문서 정책](../../00.workspace/03.process/0003-documentation.md)                     | `npm run validate:docs` |
| 설계를 묶음에 두고 단계 02를 없앤 이유 | [결정 기록](../../00.workspace/02.architecture/02.decisions/README.md)에 새 `WS-ADR` | `npm run validate:docs` |
| 두 역할이 Task에 쓰는 범위             | [역할 안내](../../../.agents/roles/README.md)                                        | `npm run validate:docs` |

##### Consumer Updates

역할 문서를 바꾸면 공급자별 역할 파일을 함께 만듭니다. 문서 구조를 그린 그림이 옛 폴더를 보이면 함께 고칩니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

Spec과 Plan의 승인을 받은 뒤 작업 단위의 순서대로 진행합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고, 따라간 보고와 운영자의 검토가 Task와 PR에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0016](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
