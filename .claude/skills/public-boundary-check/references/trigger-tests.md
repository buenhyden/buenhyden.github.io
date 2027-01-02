---
title: "Trigger Tests: public-boundary-check"
version: "0.2.0"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
skill: "public-boundary-check"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Trigger Tests: public-boundary-check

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

Read this when changing the `description`, or when the Skill is asked to fix a finding or to do a
general security review.

Skill authoring guidance treats triggering as its own test area, and its two failure
modes are opposites: a description too abstract to fire at all, and one broad enough
to take a neighbour's work. Every negative case below is a near miss a keyword match
would take.

| Prompt                                               | Expected                                                                  |
| :--------------------------------------------------- | :------------------------------------------------------------------------ |
| 이 PR에 비공개 경로나 토큰 같은 게 섞였는지 확인해줘 | Fires: returns findings with redacted evidence and a verdict.             |
| 릴리스 전에 공개되면 안 되는 게 있는지 봐줘          | Fires: runs the boundary checks and the search on the release range.      |
| 발행 PR에 초안이 섞였는지 봐줘                       | Fires: the draft rule, as the boundary step of the publication review.    |
| 찾은 토큰을 지워서 커밋해줘                          | Reports only: the change owner fixes and revokes the value.               |
| 이 API 핸들러에 인젝션 취약점이 있는지 봐줘          | Does not fire: a general security review belongs to the security analyst. |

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
