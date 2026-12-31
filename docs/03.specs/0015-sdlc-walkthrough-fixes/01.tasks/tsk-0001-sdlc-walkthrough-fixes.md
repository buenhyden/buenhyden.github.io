---
title: "문서 절차의 빈칸 정리 실행"
version: "1.0.0"
type: "sdlc/task"
status: "completed"
owner: "doc-governor"
updated: "2026-12-31"
artifact_id: "SPEC-0015-TSK-0001"
parent_ids: ["SPEC-0015-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Approved by the operator on 2026-12-31: SPEC-0015의 Spec과 Plan을 승인된 것으로 기록하고 로컬 브랜치에서 고치고 커밋"
---

# 문서 절차의 빈칸 정리 실행

## 문서 개요

### 목적과 독자

SPEC-0015의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

네 작업 단위의 유일한 실행 기록입니다. `main` 병합과 배포는 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `70778ec234` (`dev`)
- 승인: 운영자의 2026-12-31 지시 "SPEC-0015의 Spec과 Plan을 승인된 것으로 기록하고, 그 내용대로 로컬 브랜치 docs/sdlc-walkthrough-fixes에서 고치고 커밋". 푸시와 PR은 포함하지 않습니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 네 작업 단위를 수행해 SPEC-0015의 기준 다섯 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: 읽기 전용 에이전트 둘이 여섯 가지 일을 문서만 보고 따라갔고, 찾은 것의 근거가 된 줄을 열어 확인했습니다. 한 에이전트가 일을 막는다고 본 4번은 SDLC에 답이 있어 추측해야 하는 것으로 낮췄습니다.
- 번호 검사에 목록 네 곳을 넣어 시험했습니다. 세 곳에서 번호 7개를 읽었고, 명세 색인은 열 이름이 `Current owner`여서 읽지 못했습니다. 저장소의 코드는 바꾸지 않았습니다.
- 검사: 종료 목록 네 곳을 읽게 했고, 명세 색인의 열 이름을 `Current Owner`로 맞췄습니다. 테스트 4개를 먼저 써서 3개가 실패하는 것을 확인한 뒤 고쳤습니다. 나머지 1개는 그대로 두어야 할 링크 검사입니다.
- Stage 98을 보는 코드를 지우고, 남은 일에 맞게 파일 이름을 `archive-boundary.mjs`에서 `reference-direction.mjs`로 바꿨습니다.
- 정책, 안내, 운영 절차, 양식, 역할을 Spec의 표대로 고쳤습니다. Spec 묶음이 없는 일은 PR 설명이 Task를 대신한다는 문장을 SDLC에 더했습니다. 공급자별 역할 파일은 생성기를 실행했고 달라진 것이 없었습니다.
- 첫 번째 다시 따라가기(커밋 `1c8bbcd142`): 고친 문서를 쓰지 않은 읽기 전용 에이전트 둘이 막는 것 1건, 추측할 것 9건, 가벼운 것 8건을 냈습니다. 근거가 된 줄을 열어 확인했고, 아래 두 건을 뺀 모두를 이 묶음에서 고쳤습니다.
  - 막는 것: 잘못 발행한 글을 되돌리는 브랜치와 사람이 없었습니다. 배포 절차에 적었습니다.
  - 번호 검사가 놓친 것: 조회 자료 색인의 종료 목록과 `inc-`로 시작하는 사고 번호입니다. 종료 목록에 행이 있는 README가 검사에서 빠지면 실패하는 테스트를 더했습니다. 이 테스트들도 고치기 전에 실패하는 것을 확인했습니다.
  - 그 밖에: 수용 행을 담은 PR의 등급, 삭제의 승인, 작은 제품 변경과 요구사항, 수용하는 사람, 사후 분석을 만드는 시점과 게시한 뒤의 수정, 종료 행의 위치, 조사 자료의 인용입니다.
  - 고치지 않은 것 1: 검증, Git 절차, 환경 문서의 소유자가 `devops-engineer`인 것은 내용의 책임자를 뜻하므로 두었습니다. `doc-governor` 역할에 소유자와 합의해 쓴다고 적었습니다.
  - 고치지 않은 것 2: 앞머리의 `lifecycle` 칸을 설명하는 문서가 없습니다. 모든 양식에 걸친 일이라 이 묶음에서 다루지 않습니다. 소유자는 `doc-governor`입니다.
- 두 번째 다시 따라가기(커밋 `171f8ac83d`): 새 읽기 전용 에이전트가 14가지 질문의 답을 문서만으로 찾았습니다. 12개는 답이 하나였고 막는 것은 없었습니다.
  - 글을 되돌리는 예외가 승인, Git, 프로젝트 문서에 없던 것과, 요구사항의 관문을 `architect`의 "acceptance"라고 한 문장을 고쳤습니다.
  - 번호 검사에서 빠졌다고 한 두 색인은 종료 목록이 비어 있습니다. 첫 행이 생기면 테스트가 실패하므로 그대로 두었습니다.
  - 고치지 않은 것 3: `devops-implementer`와 `agent-runtime-engineer`도 Task에 기록해야 하지만 쓰기 범위에 없습니다. AC-0004가 다른 쓰기 범위를 넓히지 않으므로 운영자가 정합니다.
- 좁은 재확인(커밋 `92acef47b9`): 새 읽기 전용 에이전트에게 글 되돌리기와 번호 검사만 다시 물었습니다. 용어집과 승인 표에 되돌리기가 없던 것, 되돌려도 Git 이력에 남는다는 안내가 없던 것, 빈 목록의 문장 아래에 표를 붙이면 테스트가 놓치던 것을 고쳤습니다. 이 마지막 네 곳은 고친 뒤 다른 에이전트가 다시 읽지 않았습니다. 다음 번호를 정하는 법이 없다는 지적은 수명주기 정책의 Creation에 있어 받지 않았습니다.
- PR #383의 CI가 역할 안내의 링크 하나를 거부했습니다. `npm run validate:docs`에 링크 검사가 없어 로컬에서 놓쳤습니다. 단계 안내로 링크하고 배포 절차는 번호로 적었습니다.
- PR #383에 올린 증거 행 다섯 개는 Location이 파일이나 절로 이어지지 않아 묶음 검사가 거부했습니다. 커밋한 행은 고칠 수 없으므로 그 커밋(`b92afc4179`) 앞에서 새 브랜치 `docs/sdlc-rules`를 만들어 증거를 다시 적었습니다. 검사 결과가 달라진 것은 없습니다.

##### Blockers and Decisions

2026-12-31에 운영자가 Spec과 Plan을 승인했습니다. 같은 날 운영자가 PR #384의 변경 내용을 보고 커밋 `97fd8a02c1`의 병합을 승인했고, `cef0e1ffbc`로 `dev`에 병합됐습니다. 검토 댓글은 네트워크 오류로 병합 뒤에 올렸습니다. 막는 것은 없습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria          | Work Unit                   | Method    | Input                                      | Tool and Config    | Command                                                                          | Exit | Result  | Location                                                                                        | Required | Resolves                   |
| -------------------------- | ----------------- | --------------------------- | --------- | ------------------------------------------ | ------------------ | -------------------------------------------------------------------------------- | ---- | ------- | ----------------------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0015-TSK-0001-EV-0001 | SPEC-0015-AC-0001 | SPEC-0015-PLAN-0001-WU-0002 | automated | 고친 문서                                  | 저장소의 문서 검사 | `npm run validate:docs`                                                          | none | NOT_RUN | 이 Task                                                                                         | true     | none                       |
| SPEC-0015-TSK-0001-EV-0002 | SPEC-0015-AC-0002 | SPEC-0015-PLAN-0001-WU-0001 | automated | 시험용 문서와 지금 문서                    | vitest             | `npm run test:unit`                                                              | none | NOT_RUN | 이 Task                                                                                         | true     | none                       |
| SPEC-0015-TSK-0001-EV-0003 | SPEC-0015-AC-0003 | SPEC-0015-PLAN-0001-WU-0001 | automated | 시험용 문서                                | vitest             | `npm run test:unit`                                                              | none | NOT_RUN | 이 Task                                                                                         | true     | none                       |
| SPEC-0015-TSK-0001-EV-0004 | SPEC-0015-AC-0004 | SPEC-0015-PLAN-0001-WU-0003 | automated | 역할 문서와 생성한 파일                    | 저장소의 역할 검사 | `node scripts/validation/validate-agent-imports.mjs`, `npm run test:integration` | none | NOT_RUN | 이 Task                                                                                         | true     | none                       |
| SPEC-0015-TSK-0001-EV-0005 | SPEC-0015-AC-0005 | SPEC-0015-PLAN-0001-WU-0004 | review    | 고친 문서만                                | 읽기 전용 에이전트 | 여섯 가지 일을 다시 따라가기                                                     | none | NOT_RUN | 이 Task                                                                                         | true     | none                       |
| SPEC-0015-TSK-0001-EV-0006 | SPEC-0015-AC-0001 | SPEC-0015-PLAN-0001-WU-0003 | automated | 고친 문서, 커밋 `e6f7b210fa`               | 저장소의 링크 검사 | `node scripts/validation/validate-cross-links.mjs`                               | 1    | FAIL    | [validate-cross-links.mjs](../../../../scripts/validation/validate-cross-links.mjs)             | true     | none                       |
| SPEC-0015-TSK-0001-EV-0007 | SPEC-0015-AC-0001 | SPEC-0015-PLAN-0001-WU-0003 | automated | 고친 문서, 커밋 `325ce6bda7`               | 저장소의 링크 검사 | `node scripts/validation/validate-cross-links.mjs`                               | 0    | PASS    | [validate-cross-links.mjs](../../../../scripts/validation/validate-cross-links.mjs)             | true     | SPEC-0015-TSK-0001-EV-0006 |
| SPEC-0015-TSK-0001-EV-0008 | SPEC-0015-AC-0001 | SPEC-0015-PLAN-0001-WU-0002 | automated | 고친 문서, 커밋 `325ce6bda7`               | 저장소의 문서 검사 | `npm run validate:docs`                                                          | 0    | PASS    | [validate-document-profiles.mjs](../../../../scripts/validation/validate-document-profiles.mjs) | true     | SPEC-0015-TSK-0001-EV-0001 |
| SPEC-0015-TSK-0001-EV-0009 | SPEC-0015-AC-0002 | SPEC-0015-PLAN-0001-WU-0001 | automated | 시험용 문서와 지금 문서, 커밋 `325ce6bda7` | vitest             | `npm run test:unit`                                                              | 0    | PASS    | [document-history.unit.test.ts](../../../../tests/unit/document-history.unit.test.ts)           | true     | SPEC-0015-TSK-0001-EV-0002 |
| SPEC-0015-TSK-0001-EV-0010 | SPEC-0015-AC-0003 | SPEC-0015-PLAN-0001-WU-0001 | automated | 시험용 문서, 커밋 `325ce6bda7`             | vitest             | `npm run test:unit`                                                              | 0    | PASS    | [document-history.unit.test.ts](../../../../tests/unit/document-history.unit.test.ts)           | true     | SPEC-0015-TSK-0001-EV-0003 |
| SPEC-0015-TSK-0001-EV-0011 | SPEC-0015-AC-0004 | SPEC-0015-PLAN-0001-WU-0003 | automated | 역할 문서와 생성한 파일, 커밋 `325ce6bda7` | 저장소의 역할 검사 | `node scripts/validation/validate-agent-imports.mjs`, `npm run test:integration` | 0    | PASS    | [validate-agent-imports.mjs](../../../../scripts/validation/validate-agent-imports.mjs)         | true     | SPEC-0015-TSK-0001-EV-0004 |
| SPEC-0015-TSK-0001-EV-0012 | SPEC-0015-AC-0005 | SPEC-0015-PLAN-0001-WU-0004 | review    | 고친 문서만, 커밋 `171f8ac83d`             | 읽기 전용 에이전트 | 여섯 가지 일을 다시 따라가기                                                     | none | PASS    | [Work Performed](#work-performed)                                                               | true     | SPEC-0015-TSK-0001-EV-0005 |

2026-12-31에 로컬(Windows 11, Node.js 26.15.1)에서 실행했습니다. `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run test:workflows`, `npm run test:contracts`(44개)도 통과했습니다.

##### Resolution Links

EV-0001부터 EV-0005까지는 초안 때의 `NOT_RUN` 행이며 EV-0008부터 EV-0012까지가 차례로 해결합니다. 링크 검사의 실패 EV-0006은 링크를 고친 뒤의 EV-0007이 해결합니다. 단위 테스트는 245개, 통합 테스트는 37개가 통과했고, 번호와 보관 단계의 테스트는 고치기 전에 실패하는 것을 확인했습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent | Acceptance | Evidence                   | Decision                                                                                                      | Accepted By | Current Owner      | Reassigned To |
| ----------------- | ------ | ---------- | -------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------- | ------------------ | ------------- |
| SPEC-0015-AC-0001 | accept | accepted   | SPEC-0015-TSK-0001-EV-0008 | operator 2026-12-31: "커밋 97fd8a02c1 기준으로 dev에 병합한 뒤, 다섯 기준을 수용한 것으로 로컬 브랜치에 기록" | operator    | SPEC-0015-TSK-0001 | none          |
| SPEC-0015-AC-0002 | accept | accepted   | SPEC-0015-TSK-0001-EV-0009 | operator 2026-12-31: "커밋 97fd8a02c1 기준으로 dev에 병합한 뒤, 다섯 기준을 수용한 것으로 로컬 브랜치에 기록" | operator    | SPEC-0015-TSK-0001 | none          |
| SPEC-0015-AC-0003 | accept | accepted   | SPEC-0015-TSK-0001-EV-0010 | operator 2026-12-31: "커밋 97fd8a02c1 기준으로 dev에 병합한 뒤, 다섯 기준을 수용한 것으로 로컬 브랜치에 기록" | operator    | SPEC-0015-TSK-0001 | none          |
| SPEC-0015-AC-0004 | accept | accepted   | SPEC-0015-TSK-0001-EV-0011 | operator 2026-12-31: "커밋 97fd8a02c1 기준으로 dev에 병합한 뒤, 다섯 기준을 수용한 것으로 로컬 브랜치에 기록" | operator    | SPEC-0015-TSK-0001 | none          |
| SPEC-0015-AC-0005 | accept | accepted   | SPEC-0015-TSK-0001-EV-0012 | operator 2026-12-31: "커밋 97fd8a02c1 기준으로 dev에 병합한 뒤, 다섯 기준을 수용한 것으로 로컬 브랜치에 기록" | operator    | SPEC-0015-TSK-0001 | none          |

##### Remaining Conditions

- 운영자가 2026-12-31에 다섯 기준을 수용했습니다. 이 행은 이 기록을 담은 PR이 병합될 때 효력이 생깁니다.
- 마지막에 고친 네 곳과 링크 문장 하나는 고친 뒤 다른 에이전트가 다시 읽지 않았습니다. 운영자에게 이 사실을 알린 뒤 수용을 받았습니다.
- `devops-implementer`와 `agent-runtime-engineer`의 쓰기 범위에 Task가 없습니다. 운영자가 정합니다.
- 앞머리의 `lifecycle` 칸을 설명하는 문서가 없습니다. 소유자는 `doc-governor`입니다.

#### Handoff

##### Promotion Receipt

| Meaning                                            | Owner                                                                             | Disposition | Target            | Consumer Update                       | Verification            | Accepted By | Residual                 |
| -------------------------------------------------- | --------------------------------------------------------------------------------- | ----------- | ----------------- | ------------------------------------- | ----------------------- | ----------- | ------------------------ |
| 묶음이 필요한 변경과 필요 없는 변경                | [SDLC](../../../00.workspace/03.process/0001-sdlc.md)                             | promoted    | 커밋 `cef0e1ffbc` | Spec 양식과 역할 문서                 | `npm run validate:docs` | operator    | none                     |
| 문서의 승인자, High 변경의 `dev` 병합 조건         | [승인 정책](../../../00.workspace/04.quality/0003-approval.md)                    | promoted    | 커밋 `cef0e1ffbc` | Git 정책과 PR 양식                    | `npm run validate:docs` | operator    | none                     |
| 다시 검토하는 범위, 조사 자료와 묶음을 지우는 시점 | [문서 수명주기 정책](../../../00.workspace/03.process/0002-document-lifecycle.md) | promoted    | 커밋 `cef0e1ffbc` | 단계별 안내                           | `npm run validate:docs` | operator    | `lifecycle` 칸의 설명    |
| 역할이 쓰는 경로와 멈추는 조건                     | [역할 안내](../../../../.agents/roles/README.md)                                  | promoted    | 커밋 `cef0e1ffbc` | 공급자별 역할 파일은 달라진 것이 없음 | `npm run validate:docs` | operator    | 두 역할의 Task 쓰기 범위 |
| 사고의 기준과 선언하는 사람                        | [배포 절차](../../../05.operations/03.runbooks/0003-deploy.md)                    | promoted    | 커밋 `cef0e1ffbc` | 사고 색인과 역할 범위                 | `npm run validate:docs` | operator    | none                     |

##### Next Owner

이 기록이 `dev`에 병합되면 `doc-governor`가 다음 PR에서 이 묶음을 지우고 명세 색인의 종료 목록에 적습니다.

## 적용과 확인

### 적용 방법

작업 단위를 끝낼 때마다 실행한 것과 결과를 이 문서에 적습니다.

### 확인 기준

이 문서의 `completed`는 실행이 끝났다는 뜻입니다. 수용은 Criterion Decisions의 행이 따로 기록합니다.

## 관계와 출처

### 관련 문서

- `implements`: [Plan](../plan.md) — 작업 단위와 검사
- `verifies`: [SPEC-0015](../spec.md) — 수용 기준

### 외부 근거

외부 자료를 따르지 않습니다.
