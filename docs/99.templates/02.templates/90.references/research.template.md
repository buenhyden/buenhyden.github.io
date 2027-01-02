---
title: "{{TITLE}}"
version: "0.1.0"
type: "reference/research"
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

<!-- 작성 안내: 연구 결과 하나를 출처, 한계와 함께 기록합니다. 실제 독자와 이 문서로 수행할 일을 설명합니다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 안내: 결과와 그 출처 증거를 소유합니다. 적용 대상과 제외 범위를 설명합니다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 안내: 필요한 입력, 권한, 선행 조건을 기록합니다. 해당 없으면 이유를 설명합니다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 안내: 조사 질문과 범위 · 1차 출처·확인 시점 · 사실·추론·한계 · 채택·제외와 적용 설계. 아래 역할별 본문의 의미와 표 계약을 보존합니다. -->

#### Question and Scope

##### Question

<!-- 작성 안내: 연구 질문과 답이 필요한 사람을 적습니다. -->

{{QUESTION}}

#### Sources

##### Primary Sources

<!-- 작성 안내: 연구에서 읽은 출처 하나를 한 행에 적습니다. 칸은 연구가 기록한 내용으로만 채웁니다. 버전이나 날짜를 지어내지 않고 `Not stated in this document.`라고 적습니다. -->

| Source ID     | Source     | Version     | Checked At     | Finding     | Application     | Limits     |
| ------------- | ---------- | ----------- | -------------- | ----------- | --------------- | ---------- |
| {{SOURCE_ID}} | {{SOURCE}} | {{VERSION}} | {{CHECKED_AT}} | {{FINDING}} | {{APPLICATION}} | {{LIMITS}} |

{{EVIDENCE}}

##### Versions and Dates

<!-- 작성 안내: 연구한 날짜와 출처를 검토한 날짜를 기록합니다. 나중에 링크나 서식만 고치면 `updated`만 바꾸고 이 값은 그대로 둡니다. -->

```yaml
researched_at: "{{UPDATED}}"
source_reviewed: "{{UPDATED}}"
```

#### Analysis

##### Findings

<!-- 작성 안내: 출처가 있는 사실과 추론을 구분합니다. -->

{{FINDINGS}}

##### Alternatives

<!-- 작성 안내: 연구에서 살핀 대안을 비교합니다. -->

{{ALTERNATIVES}}

#### Application and Limits

##### Design Implications

<!-- 작성 안내: 권고를 적고, 이 증거의 로컬 소유자나 소비자를 연결합니다. -->

{{DESIGN_IMPLICATIONS}}

##### Unverified Conditions

<!-- 작성 안내: 증거의 한계와 적용할 수 있는 범위를 적습니다. 도입을 제안하면 바뀌는 것, 제외하는 것과 검사를 적습니다. -->

{{UNVERIFIED_CONDITIONS}}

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
