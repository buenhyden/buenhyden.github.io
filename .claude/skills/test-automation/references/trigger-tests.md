---
title: "Trigger Tests: test-automation"
version: "0.2.0"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
skill: "test-automation"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Trigger Tests: test-automation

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

Read this when changing the `description`, or when the Skill accepts E2E or load-test execution it places out of scope.

Skill authoring guidance treats triggering as its own test area, and its two failure
modes are opposites: a description too abstract to fire at all, and one broad enough
to take a neighbour's work. Every negative case below is a near miss a keyword match
would take.

| Prompt                                                                                 | Expected                                                                   |
| :------------------------------------------------------------------------------------- | :------------------------------------------------------------------------- |
| `scripts/lib/docs/document-profile-validator.mjs`의 섹션 검사에 경계값 테스트 추가해줘 | Fires: boundary analysis then test implementation.                         |
| 지금 테스트 커버리지에서 빠진 위험 구간 분석해줘                                       | Fires: risk-based coverage analysis.                                       |
| Playwright로 홈 탭 전환 E2E 시나리오 만들어줘                                          | Does not fire: the description places E2E/UI execution outside this skill. |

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
