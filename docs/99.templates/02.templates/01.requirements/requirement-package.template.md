---
title: "{{TITLE}}"
version: "0.1.0"
type: "sdlc/requirement"
status: "draft"
owner: "{{OWNER}}"
updated: "2026-12-02"
artifact_id: "{{ARTIFACT_ID}}"
layer: "requirements"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# {{TITLE}}

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: State user goals, requirements, constraints and acceptance. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns the current requirements and their effect. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 문제와 실제 소비자 · 기능·품질 요구 · 제약과 인터페이스 참조 · 관찰 가능한 수용 조건. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

#### Overview

##### Problem and Outcome

<!-- 작성 규칙: State the user problem, the need and the value, and the observable outcome that shows it is met. -->

{{PROBLEM_AND_OUTCOME}}

##### Stakeholders

{{STAKEHOLDERS}}

#### Scope

##### In Scope

{{IN_SCOPE}}

##### Constraints and Exclusions

{{CONSTRAINTS_AND_EXCLUSIONS}}

#### Requirements

##### Functional Requirements

<!-- 작성 규칙: One row per solution-independent need with a qualified ID:
     `REQ-####-FR-####`. Interface surfaces belong in interface_refs, keyed by the owning FR or NFR; omit that optional frontmatter map when no surface applies. Never issue a new IF ID. Rationale says why it is needed,
     Acceptance gives a decidable condition and Priority is must, should or
     could. Leave design and implementation detail to Architecture and Spec
     owners. A retired ID stays below the table with its retirement date. -->

| Requirement ID     | Statement     | Rationale     | Acceptance     | Priority     |
| ------------------ | ------------- | ------------- | -------------- | ------------ |
| {{REQUIREMENT_ID}} | {{STATEMENT}} | {{RATIONALE}} | {{ACCEPTANCE}} | {{PRIORITY}} |

##### Quality Requirements

<!-- 작성 규칙: One row per quality requirement with a `REQ-####-NFR-####`
     ID in the same columns; its Acceptance states the measure and target. When
     none applies, say so in one sentence instead of a table. -->

{{QUALITY_REQUIREMENTS}}

#### Traceability

##### Sources

<!-- 작성 규칙: Link the sources and constraints this package rests on. -->

{{SOURCES}}

##### Verification Links

<!-- 작성 규칙: Link each downstream Architecture, Spec or evidence owner
     by full qualified requirement ID and state how acceptance is decided.
     Name a removed owner by ID and current owner, never a link; a
     `<commit>:<path>` locator is optional provenance. -->

{{VERIFICATION_LINKS}}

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
