---
title: "{{TITLE}}"
version: "0.1.0"
type: "governance/prompt-contract"
status: "draft"
owner: "{{OWNER}}"
updated: "2026-11-22"
artifact_id: "{{ARTIFACT_ID}}"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# {{TITLE}}

## 문서 개요

### 목적과 독자

<!-- Author prompt: Define a reusable prompt's input, output and validation contract. Name the real readers and what they do with this document. A changed prompt is written again in full, not as a difference from the earlier version. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- Author prompt: Owns one prompt's contract. State what it applies to and what it leaves out. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- Author prompt: Record the inputs, authority and preconditions it needs. When none applies, say why. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- Author prompt: Goal and scope of the run · confirmed inputs and the design it depends on · what to build and how · verification, completion, cleanup and next step. Keep the meaning and table contracts of the role sections below. -->

#### Invocation

{{INVOCATION}}

#### Retirement

<!-- Author prompt: Optional. State the condition that retires this contract; delete the section when none applies. -->

{{RETIREMENT}}

#### Output Contract

{{OUTPUT_CONTRACT}}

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
