---
title: "common/claude-agent template definition"
version: "1.1.0"
kind: "native-asset"
owner: "doc-governor"
lifecycle: "draft"
scope:
  subject: "common/claude-agent"
  layer: "template"
---

# common/claude-agent template definition

## 문서 개요

### 목적과 독자

<!-- Author prompt: Expose a shared role to Claude Code. Name the real readers and what they do with this document. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- Author prompt: Owns Claude frontmatter and the import of the shared role. State what it applies to and what it leaves out. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- Author prompt: Record the inputs, authority and preconditions it needs. When none applies, say why. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- Author prompt: Native format and its real consumer · required native fields and features · match with the shared contract · check of generation, parsing and execution. Keep the meaning and table contracts of the role sections below. -->

<!-- Author prompt: For a read-only Role the provider generator inserts tools: Read, Glob, Grep and refuses writes, shell and delegation. The tools field is optional in this native profile and is not applied to every Role. Hooks and process isolation are a separate environment boundary. -->

```native-payload
---
name: "{{ROLE_NAME}}"
description: "{{DESCRIPTION}}"
model: "{{MODEL}}"
effort: "{{EFFORT}}"
artifact_id: "{{ARTIFACT_ID}}"
---

# Claude Agent — {{HEADING_ROLE_NAME}}

Read `{{SHARED_IMPORT}}` from the repository root.
Read `{{SCOPE_IMPORT}}` from the repository root before acting.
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
