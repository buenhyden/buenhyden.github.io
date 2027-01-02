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

<!-- Author prompt: Package a reusable, invoked procedure. Name the real readers and what they do with this document. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- Author prompt: Owns the procedure, its inputs and outputs and its checks. State what it applies to and what it leaves out. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- Author prompt: Record the inputs, authority and preconditions it needs. When none applies, say why. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- Author prompt: Purpose and entry conditions · required inputs, tools and authority · procedure and conditions of choice · result, failure and cleanup. Keep the meaning and table contracts of the role sections below. -->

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

<!-- Author prompt: State what the procedure is for and the request that triggers it; keep it consistent with `description`. -->

{{WHEN_TO_USE}}

### When Not to Use

<!-- Author prompt: Name the requests it does not cover, the standing rules it does not replace and the owner of neighbouring work. -->

{{WHEN_NOT_TO_USE}}

## Procedure

### Steps

<!-- Author prompt: Name the required inputs, their revision and the approval the procedure needs, then give the ordered steps: what to check first, what to do and the expected result of each. -->

{{INPUTS}}

{{STEPS}}

### Failure Handling

<!-- Author prompt: State what to do when a step fails, when to stop, how to recover and whom to hand off to. -->

{{FAILURE_HANDLING}}

## Outputs

### Artifacts

<!-- Author prompt: Name the outputs, their consumers and what is kept. -->

{{OUTPUTS}}

### Handoff

<!-- Author prompt: State what remains and who owns it next, and link the related documents. -->

{{HANDOFF}}

## Verification

### Checks

<!-- Author prompt: Give the normal, violation and regression checks and the condition to pass; put commands in a `bash` block. -->

{{CHECKS}}

### Limits

<!-- Author prompt: State what completion covers and what it does not prove or decide. -->

{{LIMITS}}
```

## 적용과 확인

### 적용 방법

<!-- Author prompt: Explain the order in which it is applied and who consumes it. -->

{{APPLICATION_METHOD}}

### 확인 기준

<!-- Author prompt: Record the conditions of success and failure and the evidence of the check. Keep the document lifecycle apart from execution, verification and acceptance. -->

{{VERIFICATION_CRITERIA}}

## 관계와 출처

### 관련 문서

<!-- Author prompt: Name each relation as requires, designs, implements, verifies, operates or defines, with a relative link and its reason. When there is none, say why. -->

{{RELATED_DOCUMENTS}}

### 외부 근거

<!-- Author prompt: Link each external source and state what it is used for. When there is no external source, say why. -->

{{EXTERNAL_SOURCES}}
