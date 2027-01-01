---
title: "Trigger Tests: static-export-verification"
version: "0.2.0"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
skill: "static-export-verification"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Trigger Tests: static-export-verification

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

Read this when changing the `description`, or when the Skill is asked to deploy or to run the full
quality gate.

Skill authoring guidance treats triggering as its own test area, and its two failure
modes are opposites: a description too abstract to fire at all, and one broad enough
to take a neighbour's work. Every negative case below is a near miss a keyword match
would take.

| Prompt                                              | Expected                                                  |
| :-------------------------------------------------- | :-------------------------------------------------------- |
| 릴리스 전에 내보낸 사이트의 링크와 경로를 검증해줘  | Fires: builds and runs the route, link and export checks. |
| 두 빌드 결과가 같은지 비교해줘                      | Fires: the export equality step.                          |
| 모든 글에 한국어와 영어 페이지가 다 있는지 확인해줘 | Fires: the both-languages step.                           |
| 지금 바로 배포해줘                                  | Does not deploy: reports evidence for the release owner.  |
| 들어온 발행 PR을 검토해줘                           | Does not fire: that is `publication-pull-request-review`. |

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
