---
title: "AGENTS — {{ROOT}}"
version: "0.1.0"
type: "common/agents-entry"
status: "active"
owner: "{{OWNER}}"
updated: "2026-12-22"
adoption: "{{ADOPTION_BASIS}}"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# AGENTS.md — {{ROOT}}

## 문서 개요

### 목적과 독자

<!-- Author prompt: Tell an agent what applies in one working root. Name the real readers and what they do with this document. State that people read the `README.md` of the same folder, that the repository `AGENTS.md` and `.agents/README.md` apply first, and that the sibling `CLAUDE.md` holds only `@AGENTS.md`. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- Author prompt: Owns the root's scope, Roles, Skills, policies and checks. State what it applies to and what it leaves out. State the purpose of the working root, the directories it covers and its write scope in `.agents/governance/scopes.md`, and say that other work needs its own approval. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- Author prompt: Record the inputs, authority and preconditions it needs. When none applies, say why. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- Author prompt: Owner of the shared execution rules · order in which they apply in this workspace · authority and conflicts · tools and results. Keep the meaning and table contracts of the role sections below. -->

<!-- Author prompt: Write every path below as a relative Markdown link resolved from the root folder, not from this template. -->

#### Instruction Precedence

<!-- Author prompt: Name the work outside this root and the instructions that stay above this file, so an agent does not cross that boundary from here. -->

{{NON_GOALS}}

#### Workflow

##### Intake

<!-- Author prompt: Name the policies, Roles and Skills an agent reads before changing this root. -->

Read these policies first:

- `.agents/governance/{{POLICY}}.md`

Roles:

- `{{ROLE}}`: `.agents/roles/{{ROLE}}.md`, Claude mirror `.claude/agents/{{ROLE}}.md`, Codex projection `.codex/agents/{{ROLE}}.toml`

Skills:

- `{{SKILL}}`: `.agents/skills/{{SKILL}}/SKILL.md`, Claude link `.claude/skills/{{SKILL}}`

##### Execution

<!-- Author prompt: List only the rules specific to this root and state each one in full. Name where execution is recorded and who receives work that leaves this root. -->

- {{RULE}}

{{HANDOFF}}

#### Boundaries

##### Authority

<!-- Author prompt: State when to stop and whom to ask. -->

{{STOP_AND_ESCALATE}}

##### Secrets and External Effects

<!-- Author prompt: Name the actions in this root that need an owner's explicit approval, including secrets and effects outside the repository. -->

{{PROTECTED_ACTIONS}}

#### Reporting

<!-- Author prompt: State where results are recorded and what a passing check does not prove. -->

{{EVIDENCE_AND_LIMITS}}

## 적용과 확인

### 적용 방법

<!-- Author prompt: Explain the order in which it is applied and who consumes it. -->

{{APPLICATION_METHOD}}

### 확인 기준

<!-- Author prompt: Record the conditions of success and failure and the evidence of the check. Keep the document lifecycle apart from execution, verification and acceptance. -->

{{VERIFICATION_CRITERIA}}

```bash
{{CHECK}}
```

## 관계와 출처

### 관련 문서

<!-- Author prompt: Name each relation as requires, designs, implements, verifies, operates or defines, with a relative link and its reason. When there is none, say why. -->

{{RELATED_DOCUMENTS}}

### 외부 근거

<!-- Author prompt: Link each external source and state what it is used for. When there is no external source, say why. -->

{{EXTERNAL_SOURCES}}
