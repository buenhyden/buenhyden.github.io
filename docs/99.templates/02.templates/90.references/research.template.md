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

<!-- 작성 규칙: Record one research finding with its sources and limits. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns the finding and its source evidence. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 조사 질문과 범위 · 1차 출처·확인 시점 · 사실·추론·한계 · 채택·제외와 적용 설계. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

#### Question and Scope

##### Question

<!-- 작성 규칙: State the research question and who needs the answer. -->

{{QUESTION}}

##### Scope

<!-- 작성 규칙: State what the research covers and excludes. -->

{{SCOPE}}

#### Sources

##### Primary Sources

<!-- 작성 규칙: One row per source the research read. Take each cell from
     what the research records; write `Not stated in this document.` rather
     than inventing a version or date. -->

| Source ID     | Source     | Version     | Checked At     | Finding     | Application     | Limits     |
| ------------- | ---------- | ----------- | -------------- | ----------- | --------------- | ---------- |
| {{SOURCE_ID}} | {{SOURCE}} | {{VERSION}} | {{CHECKED_AT}} | {{FINDING}} | {{APPLICATION}} | {{LIMITS}} |

{{EVIDENCE}}

##### Versions and Dates

<!-- 작성 규칙: Record the dates the research was done and its sources were
     reviewed. Later link-only or formatting edits change `updated`, not these
     values. -->

```yaml
researched_at: "{{UPDATED}}"
source_reviewed: "{{UPDATED}}"
```

#### Analysis

##### Findings

<!-- 작성 규칙: Distinguish sourced facts from inference. -->

{{FINDINGS}}

##### Alternatives

<!-- 작성 규칙: Compare the alternatives the research considered. -->

{{ALTERNATIVES}}

#### Application and Limits

##### Design Implications

<!-- 작성 규칙: State the recommendations, and link the local owner or
     consumer of the evidence. -->

{{DESIGN_IMPLICATIONS}}

##### Unverified Conditions

<!-- 작성 규칙: State evidence limits and applicability. For a proposed
     adoption, name the change, exclusions and checks. -->

{{UNVERIFIED_CONDITIONS}}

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
