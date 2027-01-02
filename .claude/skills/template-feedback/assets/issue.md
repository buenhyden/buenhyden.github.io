---
title: "Issue Form: template-feedback"
version: "0.1.4"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2027-01-02"
skill: "template-feedback"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator approval of the template-feedback Skill (2026-12-31)"
---

# Issue Form: template-feedback

## 문서 개요

### 목적과 독자

Issue template copied and populated by sessions filing verified template-improvement reports.

### 책임과 적용 범위

Defines issue structure only; eligibility and filing rules live in [SKILL.md](../SKILL.md).

## 내용 계약

### 입력과 전제

Requires one single root cause verified against the latest template release and confirmed not to duplicate an open issue.

### 본문과 규칙

#### When To Read This

Read at Step 4 of [SKILL.md](../SKILL.md).

##### Form

Title format: `[TEMPLATE] <one-sentence statement of the defect>`. Body format:

```markdown
## Problem

<Who does what and what goes wrong. Single root cause only.>

## Evidence

<Verified release/date, reproduction steps, and observed output. Distinguish executed commands from static reads. Include the fix learned in this repository when applicable.>

## Proposal

- <Smallest concrete change first>
- <Automated check that would have caught this defect>

## Not Verified

- <Untested environments or edge cases>
```

## 적용과 확인

### 적용 방법

Populate all four headings; state `none` under `Not Verified` only when every relevant case was tested.

### 확인 기준

Contains none of the prohibited items listed in [SKILL.md](../SKILL.md), and every claim is independently reproducible.

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [Issue Example](../examples/issue.md)

### 외부 근거

No external source applies.
