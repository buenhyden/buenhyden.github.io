---
title: "common/antigravity-agent template definition"
version: "1.0.0"
kind: "native-asset"
owner: "doc-governor"
lifecycle: "draft"
scope:
  subject: "common/antigravity-agent"
  layer: "template"
---

# common/antigravity-agent template definition

## 문서 개요

### 목적과 독자

<!-- Author prompt: Expose a shared role to Antigravity as a workspace subagent. Name the real readers and what they do with this document. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- Author prompt: Owns Antigravity agent frontmatter and the pointer to the shared role. State what it applies to and what it leaves out. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- Author prompt: Record the inputs, authority and preconditions it needs. When none applies, say why. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- Author prompt: Native format and its real consumer · required native fields and features · match with the shared contract · check of generation, parsing and execution. Keep the meaning and table contracts of the role sections below. -->

<!-- Author prompt: For a read-only Role the generator limits tools to read_file. A writing Role has only read_file, write_file, edit_file and run_command. Use only documented tool names, because a wrong one can stop an Antigravity subagent. The model field takes only a tier (inherit, flash or pro), so write the model ID of the registry in the body. Keep the identifier in the artifact_id key, as the other providers do, and confirm by native observation that the loader accepts it. -->

```native-payload
---
name: "{{ROLE_NAME}}"
description: "{{DESCRIPTION}}"
model: "{{MODEL_TIER}}"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["__TOOLS__"]
artifact_id: "{{ARTIFACT_ID}}"
---

# Antigravity Agent — {{HEADING_ROLE_NAME}}

Read `{{SHARED_IMPORT}}` from the repository root.
Read `{{SCOPE_IMPORT}}` from the repository root before acting.

Assigned model: `{{MODEL_ID}}`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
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
