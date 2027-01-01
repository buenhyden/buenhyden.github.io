---
title: "common/antigravity-rule template definition"
version: "1.0.0"
kind: "native-asset"
owner: "doc-governor"
lifecycle: "draft"
scope:
  subject: "common/antigravity-rule"
  layer: "template"
---

# common/antigravity-rule template definition

## 문서 개요

### 목적과 독자

<!-- Author prompt: Expose workspace-level routing and boundary rules to Antigravity through its native `.agents/rules/*.md` discovery surface. Name the real readers and what they do with this document. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- Author prompt: Owns Antigravity native rule frontmatter and concise routing pointers to shared policies without duplicating policy bodies. State what it applies to and what it leaves out. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- Author prompt: Record the inputs, authority and preconditions it needs. When none applies, say why. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- Author prompt: Keep each native rule file under Antigravity's 24,000-byte per-file limit, written in English, with `description` and optional `trigger`, `globs`, or `summary` frontmatter keys. Route to canonical policies under `.agents/` and `docs/00.workspace/` instead of duplicating rules. -->

```native-payload
---
description: "{{DESCRIPTION}}"
trigger: "{{TRIGGER}}"
---

# Antigravity Workspace Rule — {{TITLE}}

{{RULE_BODY}}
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
