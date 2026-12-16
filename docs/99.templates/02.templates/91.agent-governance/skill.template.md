---
title: "governance/skill template definition"
version: "1.0.0"
kind: "skill"
owner: "doc-governor"
lifecycle: "draft"
scope:
  subject: "governance/skill"
  layer: "template"
---

# governance/skill template definition

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Package a reusable, invoked procedure. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns the procedure, its inputs and outputs and its checks. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 사용 목적과 진입 조건 · 필요 입력·도구·권한 · 절차와 선택 조건 · 결과·실패·정리. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

```native-payload
---
name: "{{SKILL_SLUG}}"
description: "{{DISCOVERY_DESCRIPTION}}"
metadata:
  title: "{{TITLE}}"
  version: "0.1.0"
  type: "governance/skill"
  status: "draft"
  owner: "{{OWNER}}"
  updated: "{{UPDATED}}"
  artifact_id: "{{ARTIFACT_ID}}"
---

# {{SKILL_TITLE}}

## Trigger

### When to Use

<!-- Author prompt: State what the procedure is for and the request that
     triggers it; keep it consistent with `description`. -->

{{WHEN_TO_USE}}

### When Not to Use

<!-- Author prompt: Name the requests it does not cover, the standing rules it
     does not replace and the owner of neighbouring work. -->

{{WHEN_NOT_TO_USE}}

## Procedure

### Steps

<!-- Author prompt: Name the required inputs, their revision and the approval
     the procedure needs, then give the ordered steps: what to check first,
     what to do and the expected result of each. -->

{{INPUTS}}

{{STEPS}}

### Failure Handling

<!-- Author prompt: State what to do when a step fails, when to stop, how to
     recover and whom to hand off to. -->

{{FAILURE_HANDLING}}

## Outputs

### Artifacts

<!-- Author prompt: Name the outputs, their consumers and what is kept. -->

{{OUTPUTS}}

### Handoff

<!-- Author prompt: State what remains and who owns it next, and link the
     related documents. -->

{{HANDOFF}}

## Verification

### Checks

<!-- Author prompt: Give the normal, violation and regression checks and the
     condition to pass; put commands in a `bash` block. -->

{{CHECKS}}

### Limits

<!-- Author prompt: State what completion covers and what it does not prove
     or decide. -->

{{LIMITS}}
```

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
