---
title: "{{TITLE}}"
version: "0.1.0"
type: "operation/postmortem"
status: "draft"
owner: "{{OWNER}}"
updated: "2026-11-22"
artifact_id: "{{ARTIFACT_ID}}"
layer: "operations"
occurred_at: "{{OCCURRED_AT}}"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# {{TITLE}}

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Review one incident's causes and corrective actions. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns the cause analysis and the action list. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 사건 범위 · 근거가 있는 원인·기여 조건 · 개선 조치와 책임 · 효과 확인. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

#### Facts

##### Timeline

<!-- 작성 규칙: 같은 묶음의 Incident와 판본을 연결하고, 그 시각표를 근거로 탐지·대응의 사실을 비난 없는 한국어로 적는다. 사실과 가정을 구분한다. 안정화·해결 후 분석을 작성하되 모든 재발 방지 작업이 완료됐다고 주장하지 않는다. -->

{{TIMELINE}}

##### Impact

<!-- 작성 규칙: 확인된 영향, 범위와 기간을 요약한다. -->

{{IMPACT}}

#### Causes

##### Contributing Factors

<!-- 작성 규칙: 확인된 시스템 원인과 증거로 뒷받침한 기여 요인, 탐지 공백을 설명한다. -->

{{CONTRIBUTING_FACTORS}}

##### Uncertainty

<!-- 작성 규칙: 조사 중 모르는 원인과 불확실성은 미확인으로 남기고 확인에 필요한 증거를 적는다. -->

{{UNCERTAINTY}}

#### Actions

##### Prevention

<!-- 작성 규칙: 재발 방지 조치를 한 행씩 기록하고 모든 행에 담당자와 기한을 명시한다. Status에는 `open` 또는 `closed`, Condition에는 완료 조건, Evidence에는 추적 ID 또는 확인한 회귀 증거를 적는다. `published` 뒤에는 Status와 Evidence만 고친다. -->

| Action     | Owner     | Due     | Condition     | Evidence     | Status     |
| ---------- | --------- | ------- | ------------- | ------------ | ---------- |
| {{ACTION}} | {{OWNER}} | {{DUE}} | {{CONDITION}} | {{EVIDENCE}} | {{STATUS}} |

##### Owners and Checks

<!-- 작성 규칙: 실제로 확인한 검증과 대기 중인 검증, 후속 Task, 검토 결과와 미결 사항을 적고 현재 운영 소유 문서를 연결한다. -->

{{OWNERS_AND_CHECKS}}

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
