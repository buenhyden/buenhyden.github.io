---
title: "Trigger Tests: content-package-audit"
version: "0.3.0"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
skill: "content-package-audit"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Trigger Tests: content-package-audit

## 문서 개요

### 목적과 독자

For whoever changes the `description` of this Skill: which requests must select it and
which must not.

### 책임과 적용 범위

It covers this Skill only; [SKILL.md](../SKILL.md) owns the procedure.

## 내용 계약

### 입력과 전제

Read [SKILL.md](../SKILL.md) first.

### 본문과 규칙

#### When To Read This

Read this when changing the `description`, or when the Skill edits posts or site code instead of
Stage 99 contracts.

Skill authoring guidance treats triggering as its own test area, and its two failure
modes are opposites: a description too abstract to fire at all, and one broad enough
to take a neighbour's work. Every negative case below is a near miss a keyword match
would take.

| Prompt                                                                                        | Expected                                                  |
| :-------------------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| `src/lib/content-loader.ts`의 LoadedEntry에 게시본이 안 채우는 필드가 있는 것 같은데 확인해줘 | Fires: frontmatter field boundary audit.                  |
| 정적으로 만드는 route 중에 렌더링되지 않는 게 있는지 감사해줘                                 | Fires: static route to component boundary audit.          |
| `config/taxonomy/tag-registry.json`의 태그 중 사이트가 라벨을 못 붙이는 게 있나?              | Fires: taxonomy boundary audit.                           |
| 들어온 발행 PR을 머지 전에 검토해줘                                                           | Does not fire: that is `publication-pull-request-review`. |

## 적용과 확인

### 적용 방법

Run each prompt in a fresh session after changing the `description`.

### 확인 기준

The observed selection matches the Expected column for every prompt.

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)

### 외부 근거

No external source applies.
