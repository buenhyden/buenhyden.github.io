---
title: "{{TITLE}}"
version: "0.1.0"
type: "sdlc/plan"
status: "draft"
owner: "{{OWNER}}"
updated: "2026-11-22"
artifact_id: "{{ARTIFACT_ID}}"
parent_ids: ["{{PARENT_ID}}"]
layer: "specs"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# {{TITLE}}

## 문서 개요

### 목적과 독자

<!-- 작성 안내: Spec을 구현하고 검증하고 승격하는 방법을 계획합니다. 실제 독자와 이 문서로 수행할 일을 설명합니다. 부모 Spec을 인용하고 이 Plan이 내놓는 결과를 적습니다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 안내: 작업 분해, 의존 관계, 검증 계획, 위험과 승격할 곳을 소유합니다. 적용 대상과 제외 범위를 설명합니다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 안내: 필요한 입력, 권한, 선행 조건을 기록합니다. 해당 없으면 이유를 설명합니다. 작업에 필요한 기존 계약, 소비자, 권한, 환경과 근거가 되는 Architecture·ADR 소유자를 적습니다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 안내: 작업 단위와 소비자 · 의존성과 병렬 가능 범위 · 소유 경로·권한·자원 · 구현·검증·복구 계획. 아래 역할별 본문의 의미와 표 계약을 보존합니다. -->

#### Overview

##### Constraints

<!-- 작성 안내: 이 Plan이 기대는 가정, 위험과 권한, 운영자에게 넘기는 중단 조건, 되돌릴 수 없는 것을 적습니다. 완료 시각을 미리 예측했으면 등록된 예측 표(Forecast / Work Unit / Task Type / Start / End / Time Basis / Unit / P30 / P50 / P80 / Reference Class / Samples / Input / Forecasted At / Label / Revises)로 여기에 적습니다. 작업을 시작하기 전에 기록하고 그 뒤로는 고치지 않습니다. -->

{{CONSTRAINTS}}

#### Dependencies

##### Shared Resources

<!-- 작성 안내: 두 작업 단위가 함께 쓰거나 차지하는 파일, 서비스와 환경, 그것을 합치는 사람을 적습니다. -->

{{SHARED_RESOURCES}}

#### Work Breakdown

##### Work Units

<!-- 작성 안내: 작업 단위 하나를 한 행에 적습니다. 만드는 것, 기다리는 단위(`none`이나 작업 단위의 번호), 맡은 Task, 쓸 수 있는 경로, 채우는 기준과 실행하는 검사를 적습니다. 의존 관계는 순환하지 않게 합니다. Task의 실행 상태를 되풀이하지 않습니다. -->

| Work Unit                           | Outcome  | Depends On | Owner          | Write Scope     | Acceptance                                    | Checks                                |
| ----------------------------------- | -------- | ---------- | -------------- | --------------- | --------------------------------------------- | ------------------------------------- |
| {{ARTIFACT_ID}}-WU-{{UNIT_ORDINAL}} | {{WORK}} | none       | {{TASK_LINKS}} | {{WRITE_SCOPE}} | {{SPEC_ARTIFACT_ID}}-AC-{{CRITERION_ORDINAL}} | {{ARTIFACT_ID}}-CHK-{{CHECK_ORDINAL}} |

##### Dependency Edges

<!-- 작성 안내: Depends On 열이 정하는 순서와 단위마다 되돌리는 방법을 설명합니다. -->

{{DEPENDENCY_EDGES}}

#### Verification Plan

##### Selected Checks

<!-- 작성 안내: 이 Plan이 고른 검사 하나를 Spec의 Verification Strategy 형식으로 한 행에 적습니다. 앞으로 실행할 방법만 적습니다. 실제 결과는 Task의 Evidence에 적습니다. -->

| Check ID                              | Guarantee     | Input           | Trust Boundary     | Required When     | Evidence          |
| ------------------------------------- | ------------- | --------------- | ------------------ | ----------------- | ----------------- |
| {{ARTIFACT_ID}}-CHK-{{CHECK_ORDINAL}} | {{GUARANTEE}} | {{CHECK_INPUT}} | {{TRUST_BOUNDARY}} | {{REQUIRED_WHEN}} | {{EVIDENCE_KIND}} |

##### Evidence Plan

<!-- 작성 안내: 커밋, 푸시, PR, 병합 전에 실행하는 검사를 같은 검사가 두 번 돌지 않게 적습니다. -->

{{EVIDENCE_PLAN}}

#### Promotion Map

##### Durable Owners

<!-- 작성 안내: 오래 남을 의미 하나를 한 행에 적습니다. 지금의 소유자(지속 문서로 가는 링크, 아직 없는 문서면 그것이 놓일 폴더의 README 링크)와 넘겼는지 확인하는 검사를 적습니다. 마지막 Task의 Promotion Receipt가 모든 행을 같은 소유자에서 닫습니다. 오래 남을 의미가 없는 묶음은 `execution-only | none | none` 한 행만 둡니다. -->

| Meaning     | Owner          | Verification         |
| ----------- | -------------- | -------------------- |
| {{MEANING}} | {{OWNER_LINK}} | {{CONFIRMING_CHECK}} |

##### Consumer Updates

<!-- 작성 안내: 의미마다 함께 고칠 소비자와, 기록을 남기는 Task를 적습니다. -->

{{CONSUMER_UPDATES}}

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
