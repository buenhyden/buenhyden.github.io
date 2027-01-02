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

<!-- 작성 안내: 독자가 일 하나를 끝내도록 돕습니다. 실제 독자와 이 문서로 수행할 일을 설명합니다. 첫 줄에 `독자 목적: tutorial|how-to|reference|explanation` 중 하나를 적습니다. 독자가 얻는 결과를 적습니다. -->

독자 목적: {{READER_NEED}}

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 안내: 그 일의 절차, 선행 조건과 확인 방법을 소유합니다. 적용 대상과 제외 범위를 설명합니다. 이 Guide가 다루지 않는 일과 그 일을 소유한 문서를 적습니다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 안내: 필요한 입력, 권한, 선행 조건을 기록합니다. 해당 없으면 이유를 설명합니다. 필요한 지식, 도구 판본, 시작 상태, 접근 권한과 승인, 보호 대상을 적습니다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 안내: 설명과 사용 예 · 실패 대응과 다음 조치. 아래 역할별 본문의 의미와 표 계약을 보존합니다. -->

#### Procedure

##### Steps

<!-- 작성 안내: 실제 확인한 정상 흐름을 적고 명령 순서는 소유 Runbook으로 연결합니다. 순서가 있는 절차는 `Step | Action | Expected Result | On Failure` 표로 적습니다. tutorial은 작은 단계와 단계별 기대 관찰, how-to는 상황별 절차, reference는 정확한 옵션·필드·제약, explanation은 맥락·이유·대안·관계를 담습니다. -->

{{STEPS}}

#### Troubleshooting

##### Symptoms

<!-- 작성 안내: 실패, 분기, 안전 중단 조건과 그때의 관측을 적습니다. -->

{{SYMPTOMS}}

##### Next Action

<!-- 작성 안내: 안전한 복구, 문제 해결을 이어갈 정본과 다음 담당을 안내합니다. -->

{{NEXT_ACTION}}

## 적용과 확인

### 적용 방법

<!-- 작성 안내: 실제 적용 순서와 소비자를 설명합니다. -->

{{APPLICATION_METHOD}}

### 확인 기준

<!-- 작성 안내: 성공·실패 조건과 실제 검증 근거를 기록합니다. 문서 lifecycle과 실행·검증·인수를 구분합니다. 결과 확인 방법과 성공·실패 관측을 적습니다. -->

{{VERIFICATION_CRITERIA}}

## 관계와 출처

### 관련 문서

<!-- 작성 안내: 관계는 requires/designs/implements/verifies/operates/defines로 구분하고 실제 상대경로 링크와 관계 이유를 기록합니다. 없으면 이유를 설명합니다. -->

{{RELATED_DOCUMENTS}}

### 외부 근거

<!-- 작성 안내: 외부 원문 링크와 사용 범위를 기록합니다. 외부 근거가 없으면 그 이유를 설명합니다. -->

{{EXTERNAL_SOURCES}}
