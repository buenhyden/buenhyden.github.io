---
title: "{{TITLE}}"
version: "0.1.0"
type: "operation/incident"
status: "detected"
owner: "{{OWNER}}"
updated: "2026-11-22"
artifact_id: "{{ARTIFACT_ID}}"
layer: "operations"
occurred_at: "{{OFFSET_TIMESTAMP}}"
lifecycle: "draft"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# {{TITLE}}

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Record one incident's facts, impact and resolution. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns the incident record. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 현재 사건 범위와 영향 · 관찰된 사실과 가설 · 대응 및 상태 · 후속 의무와 책임. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

#### Impact

##### Affected Users

<!-- 작성 규칙: 식별자, 발생·탐지 시각과 관찰한 사건, 영향받은 대상·서비스·데이터를 한국어로 적는다. 확인된 영향과 미확인 추정을 구분하고, 확인되지 않은 원인은 미확인으로 남긴다. -->

{{AFFECTED_USERS}}

##### Observed Scope

<!-- 작성 규칙: 관측한 범위, 심각도와 기간을 적고 추정치는 추정으로 표시한다. -->

{{OBSERVED_SCOPE}}

#### Response

##### Timeline

<!-- 작성 규칙: UTC offset을 명시한 ISO 8601 시각순으로 행위자, 관측, 결정과 의사소통을 기록한다. 결정에는 근거와 권한을 적는다. -->

{{FACTUAL_TIMELINE}}

##### Actions

<!-- 작성 규칙: 실제 완화·복구·되돌림 조치를 한 행씩 기록한다. Condition에는 조치를 실행한 조건, Evidence에는 결과를 확인한 근거를 적는다. -->

| Action     | Owner     | Condition     | Evidence     |
| ---------- | --------- | ------------- | ------------ |
| {{ACTION}} | {{OWNER}} | {{CONDITION}} | {{EVIDENCE}} |

#### Resolution

##### Verified State

<!-- 작성 규칙: 관찰한 해결 신호, 현재 상태와 남은 위험을 기록한다. 제안한 조치만으로 성공을 추정하지 않는다. 로그·측정·원문의 위치와 접근 제한, 대응 Runbook을 연결한다. -->

{{VERIFIED_STATE}}

##### Remaining Work

<!-- 작성 규칙: 동일 사고 묶음의 draft postmortem을 만들고 연결한다. 초안은 완료된 분석이 아니며 사고 해결과 재발 방지 작업 완료를 구분한다. 재발 방지 Task, 담당과 조건을 적는다. -->

{{REMAINING_WORK}}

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
