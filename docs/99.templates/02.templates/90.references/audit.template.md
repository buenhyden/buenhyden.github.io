---
title: "{{TITLE}}"
version: "0.1.0"
type: "reference/audit"
status: "draft"
owner: "{{OWNER}}"
updated: "2026-11-22"
artifact_id: "{{ARTIFACT_ID}}"
layer: "references"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# {{TITLE}}

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Record one audit observation with its evidence and limits. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns the observation as recorded at its time. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 판정 대상과 기준 · 증거 수준·조사 범위 · 발견·유지·미관측 · 개선·검증·인수 경계. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

#### Scope

##### Subject

<!-- 작성 규칙: Name the audited input, scope and comparison baseline. -->

{{SUBJECT}}

##### Read Coverage

<!-- 작성 규칙: State what was read and what was not, and the limits of the observation. -->

{{READ_COVERAGE}}

#### Findings

##### Evidence

<!-- 작성 규칙: One row per finding. Take each cell from what the audit
     records; write `Not stated in this document.` rather than inventing an
     owner or condition. Bind observed findings to sources, revisions or
     timestamps below the table. -->

| Finding ID     | Requirement     | Evidence     | Classification     | Action     | Owner     | Acceptance     |
| -------------- | --------------- | ------------ | ------------------ | ---------- | --------- | -------------- |
| {{FINDING_ID}} | {{REQUIREMENT}} | {{EVIDENCE}} | {{CLASSIFICATION}} | {{ACTION}} | {{OWNER}} | {{ACCEPTANCE}} |

{{EVIDENCE_DETAIL}}

##### Conflicts and Gaps

{{CONFLICTS_AND_GAPS}}

#### Actions

##### Owners

<!-- 작성 규칙: Name the current owner of each follow-up and link the
     evidence owner or consumer. -->

{{OWNERS}}

##### Acceptance Conditions

<!-- 작성 규칙: State the evidence needed to close each action and who
     decides. -->

{{ACCEPTANCE_CONDITIONS}}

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
