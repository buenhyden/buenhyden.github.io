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

<!-- 작성 안내: 사용자의 목표, 요구, 제약과 수용 기준을 적습니다. 실제 독자와 이 문서로 수행할 일을 설명합니다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 안내: 현재 요구사항과 그 효력을 소유합니다. 적용 대상과 제외 범위를 설명합니다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 안내: 필요한 입력, 권한, 선행 조건을 기록합니다. 해당 없으면 이유를 설명합니다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 안내: 문제와 실제 소비자 · 기능·품질 요구 · 제약과 인터페이스 참조 · 관찰 가능한 수용 조건. 아래 역할별 본문의 의미와 표 계약을 보존합니다. -->

#### Overview

##### Problem and Outcome

<!-- 작성 안내: 사용자의 문제, 필요와 가치, 채워졌음을 보여 주는 관찰할 수 있는 결과를 적습니다. -->

{{PROBLEM_AND_OUTCOME}}

##### Stakeholders

{{STAKEHOLDERS}}

#### Constraints and Exclusions

{{CONSTRAINTS_AND_EXCLUSIONS}}

#### Requirements

##### Functional Requirements

<!-- 작성 안내: 해결책과 무관한 필요 하나를 전체 번호 `REQ-####-FR-####`로 한 행에 적습니다. 인터페이스는 그것을 소유한 FR이나 NFR을 키로 interface_refs에 적습니다. 해당하는 인터페이스가 없으면 이 선택 항목을 뺍니다. 새 IF 번호는 만들지 않습니다. Rationale에는 필요한 이유, Acceptance에는 판정할 수 있는 조건을 적고, Priority는 must, should, could 가운데 하나로 적습니다. 설계와 구현의 세부는 설계와 Spec에 맡깁니다. 종료한 번호는 종료한 날짜와 함께 표 아래에 남깁니다. -->

| Requirement ID     | Statement     | Rationale     | Acceptance     | Priority     |
| ------------------ | ------------- | ------------- | -------------- | ------------ |
| {{REQUIREMENT_ID}} | {{STATEMENT}} | {{RATIONALE}} | {{ACCEPTANCE}} | {{PRIORITY}} |

##### Quality Requirements

<!-- 작성 안내: 품질 요구 하나를 `REQ-####-NFR-####` 번호와 같은 열로 한 행에 적습니다. Acceptance에는 재는 방법과 목표를 적습니다. 해당하는 것이 없으면 표 대신 한 문장으로 적습니다. -->

{{QUALITY_REQUIREMENTS}}

#### Traceability

##### Sources

<!-- 작성 안내: 이 묶음이 기대는 출처와 제약을 연결합니다. -->

{{SOURCES}}

##### Verification Links

<!-- 작성 안내: 이 요구를 받는 구조 설명, Spec이나 증거의 소유자를 전체 요구 번호로 연결하고 수용을 판정하는 방법을 적습니다. 없어진 소유자는 링크 없이 번호와 현재 소유자로 적습니다. `<commit>:<path>` 위치는 출처로 덧붙일 수 있습니다. -->

{{VERIFICATION_LINKS}}

## 적용과 확인

### 적용 방법

<!-- 작성 안내: 실제 적용 순서와 소비자를 설명합니다. -->

{{APPLICATION_METHOD}}

### 확인 기준

<!-- 작성 안내: 성공·실패 조건과 실제 검증 근거를 기록합니다. 문서 lifecycle과 실행·검증·인수를 구분합니다. -->

{{VERIFICATION_CRITERIA}}

## 관계와 출처

### 관련 문서

<!-- 작성 안내: 관계는 requires/designs/implements/verifies/operates/defines로 구분하고 실제 상대경로 링크와 관계 이유를 기록합니다. 없으면 이유를 설명합니다. -->

{{RELATED_DOCUMENTS}}

### 외부 근거

<!-- 작성 안내: 외부 원문 링크와 사용 범위를 기록합니다. 외부 근거가 없으면 그 이유를 설명합니다. -->

{{EXTERNAL_SOURCES}}
