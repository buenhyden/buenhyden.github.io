---
title: "{{TITLE}}"
version: "0.1.0"
type: "operation/runbook"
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

<!-- 작성 규칙: Give the procedure for one operation. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns preconditions, steps, validation and recovery. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 운영 목적·전제·권한 · 실행 순서 · 성공·중단 조건 · 복구·정리. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

#### Trigger and Scope

##### Trigger

<!-- 작성 규칙: 실행 조건과 목표 결과를 한국어로 작성한다. -->

{{TRIGGER}}

##### Targets

<!-- 작성 규칙: 대상 서비스·환경과 영향 범위를 적는다. -->

{{TARGETS}}

#### Preflight

##### Authority

<!-- 작성 규칙: 승인 주체, 실행 위치, 접근 권한과 환경 확인을 적는다. -->

{{AUTHORITY}}

##### Environment

<!-- 작성 규칙: 입력, 백업, 동시 작업 확인, 비밀 보호 같은 안전한 시작 상태를 적는다. -->

{{ENVIRONMENT}}

#### Procedure

##### Steps

<!-- 작성 규칙: 단계마다 표의 한 행을 쓰고, 명령과 상세 설명은 표 아래에 같은 번호로 적는다. -->

| Step     | Action     | Expected Result     | On Failure     |
| -------- | ---------- | ------------------- | -------------- |
| {{STEP}} | {{ACTION}} | {{EXPECTED_RESULT}} | {{ON_FAILURE}} |

{{ORDERED_STEPS}}

##### Stop Conditions

<!-- 작성 규칙: 중단 조건, 관측 기준과 추가 승인이 필요한 경우를 적는다. -->

{{STOP_CONDITIONS}}

#### Verification

##### Expected Results

<!-- 작성 규칙: 성공·실패 판단 신호와 기대 상태, 읽기 전용 확인을 적는다. -->

{{EXPECTED_RESULTS}}

##### Unverified Conditions

<!-- 작성 규칙: 실제 관측을 남길 위치와 판본, 실행하지 않았거나 관측하지 못한 조건을 적는다. -->

{{UNVERIFIED_CONDITIONS}}

#### Escalation

##### Next Owner

<!-- 작성 규칙: 에스컬레이션 담당자, 인계 근거와 복구할 수 없는 조건을 적고 적용 Policy와 관련 Guide를 연결한다. -->

{{NEXT_OWNER}}

##### Recovery or Forward Repair

<!-- 작성 규칙: 복구 또는 전진 수정의 조건과 단계, 데이터 보존, 복구 검증을 적는다. 되돌릴 수 없는 절차는 그 사실을 적는다. -->

{{RECOVERY_OR_FORWARD_REPAIR}}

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
