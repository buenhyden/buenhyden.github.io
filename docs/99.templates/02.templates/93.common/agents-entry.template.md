---
title: "AGENTS — {{ROOT}}"
version: "0.1.0"
type: "common/agents-entry"
status: "active"
owner: "{{OWNER}}"
updated: "2026-11-22"
adoption: "{{ADOPTION_BASIS}}"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# AGENTS.md — {{ROOT}}

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Tell an agent what applies in one working root. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns the root's scope, Roles, Skills, policies and checks. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 공통 실행 규범의 소유자 · 현재 workspace 적용 순서 · 권한·상충 처리 · 실행 도구와 결과. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

<!-- 작성 규칙: Write every path below as a relative Markdown link resolved
     from the root folder, not from this template. -->

Agent entry for this working root. People read `README.md` in the same folder.
The repository `AGENTS.md` and the Stage 00 router `.agents/README.md` apply
first; this file adds what is specific to this root. The sibling `CLAUDE.md`
holds exactly `@AGENTS.md`, so Claude loads this file for work in the root.

#### Scope

##### Allowed Scope

<!-- 작성 규칙: State the root's purpose for an agent, the directories it
     covers and the write scope from `.agents/governance/scopes.md`. -->

{{PURPOSE}}

{{SCOPE}}, as defined in `.agents/governance/scopes.md`. Work outside it needs its own approval.

##### Instruction Precedence

<!-- 작성 규칙: Name the work outside this root and the instructions that
     stay above this file, so an agent does not cross that boundary from here. -->

{{NON_GOALS}}

#### Workflow

##### Intake

<!-- 작성 규칙: Name the policies, Roles and Skills an agent reads before
     changing this root. -->

Read these policies first:

- `.agents/governance/{{POLICY}}.md`

Roles:

- `{{ROLE}}`: `.agents/roles/{{ROLE}}.md`, Claude mirror `.claude/agents/{{ROLE}}.md`, Codex projection `.codex/agents/{{ROLE}}.toml`

Skills:

- `{{SKILL}}`: `.agents/skills/{{SKILL}}/SKILL.md`, Claude link `.claude/skills/{{SKILL}}`

##### Execution

<!-- 작성 규칙: List only the rules specific to this root and state each
     one in full. Name where execution is recorded and who receives work that
     leaves this root. -->

- {{RULE}}

{{HANDOFF}}

#### Boundaries

##### Authority

<!-- 작성 규칙: State when to stop and whom to ask. -->

{{STOP_AND_ESCALATE}}

##### Secrets and External Effects

<!-- 작성 규칙: Name the actions in this root that need an owner's
     explicit approval, including secrets and effects outside the repository. -->

{{PROTECTED_ACTIONS}}

#### Verification

##### Checks

```bash
{{CHECK}}
```

##### Reporting

<!-- 작성 규칙: State where results are recorded and what a passing check
     does not prove. -->

{{EVIDENCE_AND_LIMITS}}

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
