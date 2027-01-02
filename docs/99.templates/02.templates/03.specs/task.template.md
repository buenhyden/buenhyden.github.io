---
title: "{{TITLE}}"
version: "0.1.0"
type: "sdlc/task"
status: "draft"
owner: "{{OWNER}}"
updated: "2027-01-02"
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

<!-- Author prompt: Record execution, verification, acceptance and handoff of one work unit. Name the real readers and what they do with this document. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- Author prompt: Single authored record of execution state and evidence. State what it applies to and what it leaves out. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- Author prompt: Record the inputs, authority and preconditions it needs. When none applies, say why. Name the exact input revision, the approval received, the write scope and the decisions it follows. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- Author prompt: Scope of the request and the run · what changed and what stayed · what was verified, how and with what result · acceptance by the operator and what remains. Keep the meaning and table contracts of the role sections below. -->

#### Objective and Parent

<!-- Author prompt: Name the parent Plan, the work unit and the criteria this Task serves, and what it does. -->

{{OBJECTIVE_AND_PARENT}}

<!-- Author prompt: Populate all 8 atomic execution fields below so a single session can execute and verify this Task without unbounded writes (`**/*` is forbidden; validated by `scripts/validation/validate-atomic-tasks.mjs`). -->

| Field                        | Value                     |
| :--------------------------- | :------------------------ |
| Status                       | `{{ATOMIC_STATUS}}`       |
| Risk Tier                    | `{{RISK_TIER}}`           |
| Depends On                   | `{{DEPENDS_ON}}`          |
| Design Ref                   | `{{DESIGN_REF}}`          |
| Context Inputs               | `{{CONTEXT_INPUTS}}`      |
| Allowed Touch Paths          | `{{ALLOWED_TOUCH_PATHS}}` |
| Deterministic Verify Command | `{{VERIFY_COMMAND}}`      |
| Done Criteria                | `{{DONE_CRITERIA}}`       |

#### Execution Log

##### Work Performed

<!-- Author prompt: Record what actually changed, the commands, when and by whom, including failures. A multi-item Task adds the Registry-bound Execution Items table (Item | Work Unit | Owner | Status | Blocker) here with two or more rows and removes frontmatter status: each row owns its state and the Task summary is computed on read. A single-work Task keeps frontmatter status and has no such table. Do not seed item results. A work unit with a prior forecast records its timing here (Forecast | Started | Finished | Active | Runner Wait | Operator Wait | Outcome), with `none` for what was not observed. -->

{{WORK_PERFORMED}}

##### Blockers and Decisions

<!-- Author prompt: Record failures, questions, the answers received and the condition to resume. A cancelled Task adds the Registry-bound cancellation table (Task | Reason | Decision | Required Criteria | Reassigned To) here, with one row for this Task recorded on the operator's explicit instruction. The row authorizes cancelling this Task and only the reassignments it lists, to a distinct noncancelled Task. -->

{{BLOCKERS_AND_DECISIONS}}

#### Verification Evidence

##### Results

<!-- Author prompt: Identify actual input, tool/config revision, environment and evidence locations. Name the date, each command, its exit status and the tool versions that affect the result. Each row records one observation; one run may serve several criteria, including a verification and a validation criterion, without running again. Method is `automated`, `review` or `observation`. Exit is the exit status, or `none` when nothing ran; a check not run never records 0. Result is `PASS`, `FAIL`, `ERROR`, `NOT_RUN`, `CANCELLED`, `DEFER` or `NOT_APPLICABLE` and never records an approval. Required is `true` or `false`. -->

| Evidence ID                             | Criteria                                      | Work Unit                                | Method    | Input              | Tool and Config     | Command     | Exit | Result  | Location              | Required | Resolves |
| --------------------------------------- | --------------------------------------------- | ---------------------------------------- | --------- | ------------------ | ------------------- | ----------- | ---- | ------- | --------------------- | -------- | -------- |
| {{ARTIFACT_ID}}-EV-{{EVIDENCE_ORDINAL}} | {{SPEC_ARTIFACT_ID}}-AC-{{CRITERION_ORDINAL}} | {{PLAN_ARTIFACT_ID}}-WU-{{UNIT_ORDINAL}} | automated | {{EVIDENCE_INPUT}} | {{TOOL_AND_CONFIG}} | {{COMMAND}} | none | NOT_RUN | {{EVIDENCE_LOCATION}} | true     | none     |

{{RESULTS}}

##### Resolution Links

<!-- Author prompt: A `Required` `true` row with `FAIL`, `ERROR`, `CANCELLED`, `DEFER` or `NOT_RUN` blocks its criteria until a later linked PASS row for the same criteria names it in `Resolves`; the failed row stays. State each such link and the guarantee and input the later row shares with it. -->

{{RESOLUTION_LINKS}}

#### Acceptance Decision

##### Criterion Decisions

<!-- Author prompt: One package Task owns each criterion decision. Intent is what the operator asked for (`accept`, `reject`, `not-required` or `undecided`); Acceptance is the decision (`accepted`, `rejected`, `pending` or `not-required`) and agrees with Intent. `accepted` cites this Task's Evidence row for the criterion. Write `accepted` only on the operator's explicit instruction, name that instruction in Decision and the operator in Accepted By; the row is a proposal until the operator merges the pull request that carries it. A URL or a synthetic callback proves no approval. Current Owner holds what remains; Reassigned To is `none` unless an allowed transfer names another Task. A contributing Task that owns no decision states which Task owns its criteria. -->

| Criterion                                     | Intent    | Acceptance | Evidence                                | Decision | Accepted By | Current Owner     | Reassigned To |
| --------------------------------------------- | --------- | ---------- | --------------------------------------- | -------- | ----------- | ----------------- | ------------- |
| {{SPEC_ARTIFACT_ID}}-AC-{{CRITERION_ORDINAL}} | undecided | pending    | {{ARTIFACT_ID}}-EV-{{EVIDENCE_ORDINAL}} | none     | none        | {{CURRENT_OWNER}} | none          |

##### Remaining Conditions

<!-- Author prompt: Name the checks not run, the criteria not accepted and the operational work left, each with its owner. -->

{{REMAINING_CONDITIONS}}

#### Handoff

##### Promotion Receipt

<!-- Author prompt: The final Task of the package adds the promotion receipt table (Meaning | Owner | Disposition | Target | Consumer Update | Verification | Accepted By | Residual) here, one row per meaning of the Plan's Promotion Map: the owner it now lives in, the stable ID or commit that carries it, the consumers updated with it, the check that confirmed it, the acceptance it rests on and what remains. Another Task names the final Task that carries it. -->

{{PROMOTION_RECEIPT}}

##### Next Owner

<!-- Author prompt: Name the next work, its current owner and the condition to resume or close. -->

{{NEXT_OWNER}}

## 적용과 확인

### 적용 방법

<!-- Author prompt: Explain the order in which it is applied and who consumes it. -->

{{APPLICATION_METHOD}}

### 확인 기준

<!-- Author prompt: Record the conditions of success and failure and the evidence of the check. Keep the document lifecycle apart from execution, verification and acceptance. -->

{{VERIFICATION_CRITERIA}}

## 관계와 출처

### 관련 문서

<!-- Author prompt: Name each relation as requires, designs, implements, verifies, operates or defines, with a relative link and its reason. When there is none, say why. -->

{{RELATED_DOCUMENTS}}

### 외부 근거

<!-- Author prompt: Link each external source and state what it is used for. When there is no external source, say why. -->

{{EXTERNAL_SOURCES}}
