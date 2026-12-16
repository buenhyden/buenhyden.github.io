---
title: "{{TITLE}}"
version: "0.1.0"
type: "sdlc/task"
status: "draft"
owner: "{{OWNER}}"
updated: "2026-11-22"
artifact_id: "{{ARTIFACT_ID}}"
parent_ids: ["{{PARENT_ID}}"]
layer: "specs"
lifecycle: "draft"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# {{TITLE}}

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Record execution, verification, acceptance and handoff of one work unit. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Single authored record of execution state and evidence. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 요청·실행 범위 · 변경 및 유지 결과 · 검증 대상·실행·결과 · 사용자 인수·잔여 조건. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

#### Scope

##### Objective and Parent

<!-- 작성 규칙: Name the parent Plan, the work unit and the criteria this
     Task serves, and what it does. -->

{{OBJECTIVE_AND_PARENT}}

##### Inputs and Authority

<!-- 작성 규칙: Name the exact input revision, the approval and write scope
     actually granted, the decisions relied on and the prerequisites. -->

{{INPUTS_AND_AUTHORITY}}

#### Execution Log

##### Work Performed

<!-- 작성 규칙: Record what actually changed, the commands, when and by
     whom, including failures. A multi-item Task adds the Registry-bound
     Execution Items table (Item | Work Unit | Owner | Status | Blocker) here with
     two or more rows and removes frontmatter status: each row owns its state
     and the Task summary is computed on read. A single-work Task keeps
     frontmatter status and has no such table. Do not seed item results. A
     work unit with a prior forecast records its timing here (Forecast |
     Started | Finished | Active | Runner Wait | Operator Wait | Outcome),
     with `none` for what was not observed. -->

{{WORK_PERFORMED}}

##### Blockers and Decisions

<!-- 작성 규칙: Record failures, questions, the answers received and the
     condition to resume. A cancelled Task adds the Registry-bound cancellation
     table (Task | Reason | Decision | Required Criteria | Reassigned To) here,
     with one row for this Task recorded on the operator's explicit
     instruction. The row authorizes cancelling this Task and only the
     reassignments it lists, to a distinct noncancelled Task. -->

{{BLOCKERS_AND_DECISIONS}}

#### Verification Evidence

##### Results

<!-- 작성 규칙: Identify actual input, tool/config revision, environment and
     evidence locations. Name the date, each command, its exit status and the
     tool versions that affect the result. Each row records one observation;
     one run may serve several criteria, including a verification and a
     validation criterion, without running again. Method is `automated`,
     `review` or `observation`. Exit is the exit status, or `none` when nothing
     ran; a check not run never records 0. Result is `PASS`, `FAIL`, `ERROR`,
     `NOT_RUN`, `CANCELLED`, `DEFER` or `NOT_APPLICABLE` and never records an
     approval. Required is `true` or `false`. -->

| Evidence ID                             | Criteria                                      | Work Unit                                | Method    | Input              | Tool and Config     | Command     | Exit | Result  | Location              | Required | Resolves |
| --------------------------------------- | --------------------------------------------- | ---------------------------------------- | --------- | ------------------ | ------------------- | ----------- | ---- | ------- | --------------------- | -------- | -------- |
| {{ARTIFACT_ID}}-EV-{{EVIDENCE_ORDINAL}} | {{SPEC_ARTIFACT_ID}}-AC-{{CRITERION_ORDINAL}} | {{PLAN_ARTIFACT_ID}}-WU-{{UNIT_ORDINAL}} | automated | {{EVIDENCE_INPUT}} | {{TOOL_AND_CONFIG}} | {{COMMAND}} | none | NOT_RUN | {{EVIDENCE_LOCATION}} | true     | none     |

{{RESULTS}}

##### Resolution Links

<!-- 작성 규칙: A `Required` `true` row with `FAIL`, `ERROR`, `CANCELLED`,
     `DEFER` or `NOT_RUN` blocks its criteria until a later linked PASS row for
     the same criteria names it in `Resolves`; the failed row stays. State each
     such link and the guarantee and input the later row shares with it. -->

{{RESOLUTION_LINKS}}

#### Acceptance Decision

##### Criterion Decisions

<!-- 작성 규칙: One package Task owns each criterion decision. Intent is
     what the operator asked for (`accept`, `reject`, `not-required` or
     `undecided`); Acceptance is the decision (`accepted`, `rejected`, `pending`
     or `not-required`) and agrees with Intent. `accepted` cites this Task's
     Evidence row for the criterion. Write `accepted` only on the operator's
     explicit instruction, name that instruction in Decision and the operator
     in Accepted By; the row is a proposal until the operator merges the pull
     request that carries it. A URL or a synthetic callback proves no approval.
     Current Owner holds what remains; Reassigned To is `none` unless an
     allowed transfer names another Task. A contributing Task that owns no
     decision states which Task owns its criteria. -->

| Criterion                                     | Intent    | Acceptance | Evidence                                | Decision | Accepted By | Current Owner     | Reassigned To |
| --------------------------------------------- | --------- | ---------- | --------------------------------------- | -------- | ----------- | ----------------- | ------------- |
| {{SPEC_ARTIFACT_ID}}-AC-{{CRITERION_ORDINAL}} | undecided | pending    | {{ARTIFACT_ID}}-EV-{{EVIDENCE_ORDINAL}} | none     | none        | {{CURRENT_OWNER}} | none          |

##### Remaining Conditions

<!-- 작성 규칙: Name the checks not run, the criteria not accepted and the
     operational work left, each with its owner. -->

{{REMAINING_CONDITIONS}}

#### Handoff

##### Promotion Receipt

<!-- 작성 규칙: The final Task of the package adds the promotion receipt
     table (Meaning | Owner | Disposition | Target | Consumer Update |
     Verification | Accepted By | Residual) here, one row per meaning of the
     Plan's Promotion Map: the owner it now lives in, the stable ID or commit
     that carries it, the consumers updated with it, the check that confirmed
     it, the acceptance it rests on and what remains. Another Task names the
     final Task that carries it. -->

{{PROMOTION_RECEIPT}}

##### Next Owner

<!-- 작성 규칙: Name the next work, its current owner and the condition to
     resume or close. -->

{{NEXT_OWNER}}

## 적용과 확인

### 적용 방법

<!-- 작성 규칙: 실제 적용 순서와 소비자를 설명한다. -->

{{APPLICATION_METHOD}}

### 확인 기준

<!-- 작성 규칙: 성공·실패 조건과 실제 검증 근거를 기록한다. 문서 lifecycle과 실행·검증·인수를 구분한다. -->

{{VERIFICATION_CRITERIA}}

## 관계와 출처

### 관련 문서

<!-- 작성 규칙: 관계는 requires/designs/implements/verifies/operates/defines로 구분하고 실제 상대경로 링크와 관계 이유를 기록한다. 없으면 이유를 설명한다. -->

{{RELATED_DOCUMENTS}}

### 외부 근거

<!-- 작성 규칙: 외부 원문 링크와 사용 범위를 기록한다. 외부 근거가 없으면 그 이유를 설명한다. -->

{{EXTERNAL_SOURCES}}
