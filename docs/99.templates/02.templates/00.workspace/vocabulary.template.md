---
title: "Repository Vocabulary"
version: "0.1.0"
type: "governance/vocabulary"
status: "draft"
owner: "{{OWNER}}"
updated: "2026-11-22"
artifact_id: "{{ARTIFACT_ID}}"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# Repository Vocabulary

## 문서 개요

### 목적과 독자

<!-- Author prompt: Define the shared terms every policy uses. Name the real readers and what they do with this document. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- Author prompt: Owns term meanings and names each term's Policy Owner. State what it applies to and what it leaves out. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- Author prompt: Record the inputs, authority and preconditions it needs. When none applies, say why. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- Author prompt: Term · scope · definition and readers · source owner and related rules. Keep the meaning and table contracts of the role sections below. -->

#### Normative Language

{{NORMATIVE_LANGUAGE}}

#### Core Terms

<!-- Author prompt: The shared glossary owns the Term ID table below. A local glossary links .agents/knowledge/glossary.md and does not copy this table. -->

| Term ID     | Term     | Korean     | Definition     | Not to Confuse     | Policy Owner          | Contract Version     |
| :---------- | :------- | :--------- | :------------- | :----------------- | :-------------------- | :------------------- |
| {{TERM_ID}} | {{TERM}} | {{KOREAN}} | {{DEFINITION}} | {{NOT_TO_CONFUSE}} | {{POLICY_OWNER_PATH}} | {{CONTRACT_VERSION}} |

#### Local Extensions

<!-- Author prompt: The shared execution extension uses the three columns below. Workspace terms use the four columns Term | Scope | Meaning | Owner to state their scope; a term that is also shared links the shared meaning. -->

| Term           | Meaning here      | Owner                |
| :------------- | :---------------- | :------------------- |
| {{LOCAL_TERM}} | {{LOCAL_MEANING}} | {{LOCAL_OWNER_PATH}} |

#### Maintenance

{{MAINTENANCE}}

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
