---
title: "{{TITLE}}"
version: "0.1.0"
type: "operation/guide"
status: "draft"
owner: "{{OWNER}}"
updated: "2026-11-22"
artifact_id: "{{ARTIFACT_ID}}"
layer: "operations"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# {{TITLE}}

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Help a reader complete one task. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns the procedure, prerequisites and verification for that task. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 독자의 목적과 전제 · 설명과 사용 예 · 결과 확인 · 관련 참조. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

#### Purpose

##### Audience

<!-- 작성 규칙: 첫 줄에 `독자 목적: tutorial|how-to|reference|explanation` 중 하나를 적고, 누가 어떤 상황에서 이 Guide를 쓰는지 한국어로 적는다. -->

독자 목적: {{READER_NEED}}

{{AUDIENCE}}

##### Outcome

<!-- 작성 규칙: 독자가 얻는 결과와 이 Guide가 다루지 않는 일, 그 일을 소유한 문서를 적는다. -->

{{OUTCOME}}

#### Prerequisites

##### Environment

<!-- 작성 규칙: 필요한 지식, 도구 판본, 입력과 시작 상태를 적는다. -->

{{ENVIRONMENT}}

##### Authority

<!-- 작성 규칙: 필요한 접근 권한과 승인, 보호 대상을 적는다. -->

{{AUTHORITY}}

#### Procedure

##### Steps

<!-- 작성 규칙: 실제 확인한 정상 흐름을 적고 명령 순서는 소유 Runbook으로 연결한다. 순서가 있는 절차는 `Step | Action | Expected Result | On Failure` 표로 적는다. tutorial은 작은 단계와 단계별 기대 관찰, how-to는 상황별 절차, reference는 정확한 옵션·필드·제약, explanation은 맥락·이유·대안·관계를 담는다. -->

{{STEPS}}

##### Expected Results

<!-- 작성 규칙: 결과 확인 방법과 성공·실패 관측을 적는다. -->

{{EXPECTED_RESULTS}}

#### Troubleshooting

##### Symptoms

<!-- 작성 규칙: 실패, 분기, 안전 중단 조건과 그때의 관측을 적는다. -->

{{SYMPTOMS}}

##### Next Action

<!-- 작성 규칙: 안전한 복구, 문제 해결을 이어갈 정본과 다음 담당을 안내한다. -->

{{NEXT_ACTION}}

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
