---
title: "{{TITLE}}"
version: "0.1.0"
type: "operation/policy"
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

<!-- 작성 안내: 운영에 관한 규칙 하나를 적습니다. 실제 독자와 이 문서로 수행할 일을 설명합니다. 보호하려는 의미, 통제하려는 위험과 개정 근거를 한국어로 적고 Stage 00 권한 정본을 연결합니다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 안내: 그 일의 규칙, 예외와 소유자를 소유합니다. 적용 대상과 제외 범위를 설명합니다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 안내: 필요한 입력, 권한, 선행 조건을 기록합니다. 해당 없으면 이유를 설명합니다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 안내: 적용 대상과 규범 · 집행 소유자 · 예외와 결정 권한 · 변경·검토 조건. 아래 역할별 본문의 의미와 표 계약을 보존합니다. -->

#### Rules

##### Requirements

<!-- 작성 안내: 규칙마다 한 행을 씁니다. Requirement에는 허용·금지·필수를 밝히고, Enforcement에는 실제 강제 지점 또는 `수동`, Evidence에는 확인 방법 또는 `none`을 적습니다. 대문자 MUST, SHOULD, MAY를 쓰면 RFC 2119·8174(BCP 14) 사용을 본문에 선언합니다. 낱말의 강도는 권한을 만들지 않습니다. -->

| Rule ID     | Condition     | Requirement     | Enforcement     | Evidence     |
| ----------- | ------------- | --------------- | --------------- | ------------ |
| {{RULE_ID}} | {{CONDITION}} | {{REQUIREMENT}} | {{ENFORCEMENT}} | {{EVIDENCE}} |

##### Exceptions

<!-- 작성 안내: 예외 사유, 범위, 위험과 만료 조건, 승인 주체, 재검토와 철회, 에스컬레이션 경로를 적습니다. -->

{{EXCEPTIONS}}

#### Enforcement

##### Mechanisms

<!-- 작성 안내: 집행 지점, 검사, 수동 확인과 실패 시 조치를 적고 명령 절차는 Runbook으로 연결합니다. -->

{{MECHANISMS}}

##### Limits

<!-- 작성 안내: 자동으로 강제하지 않는 규칙과 이 저장소에서 관측하지 않는 강제 지점을 적습니다. -->

{{LIMITS}}

#### Ownership

##### Owner

<!-- 작성 안내: 통제 소유자와 작성·검토·승인·실행 책임을 적습니다. -->

{{OWNER_RESPONSIBILITIES}}

##### Review Triggers

<!-- 작성 안내: 재검토를 시작하는 변경과 판본·이행·드리프트 확인 방법을 적습니다. -->

{{REVIEW_TRIGGERS}}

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
