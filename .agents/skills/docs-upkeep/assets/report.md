---
title: "Report Form: docs-upkeep"
version: "1.0.0"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2027-01-01"
skill: "docs-upkeep"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator approval to activate the docs-upkeep Skill (2027-01-01)"
---

# Report Form: docs-upkeep

## 문서 개요

### 목적과 독자

The session copies this form and fills it in for the operator, in the operator's language.

### 책임과 적용 범위

The shape of the report only. What to decide stands in [SKILL.md](../SKILL.md).

## 내용 계약

### 입력과 전제

The chosen documents were read whole and each has one decision.

### 본문과 규칙

#### When To Read This

Before the report is written.

##### Form

```markdown
# Documents of {area}, {date}

{Two or three sentences: what matters most, first what stops somebody or misleads them in
an emergency.}

Read: {number} of {number} documents, {number} in order. Not read: {what, and why}

| Document | Problem, with `file:line` on both sides                | Decision                                                 | Where                  |
| -------- | ------------------------------------------------------ | -------------------------------------------------------- | ---------------------- |
| {path}   | {what it says} / {what is true, and where that stands} | {Correct, Complete, Shorten, Split, Merge, Move, Retire} | {Here, Template, both} |

Many rows: one table for what stops a reader, one for what is wrong, one for the rest.

## Needs your answer

| Subject                                              | Choice   | Recommended      |
| ---------------------------------------------------- | -------- | ---------------- |
| {a removal, a changed rule, two rules that disagree} | {A or B} | {which, and why} |

## For the template

- {cause, in general words}: {number of the issue, or why it is not registered}

## Would keep it away

- {kind that came up more than twice}: {the one check, link or generated table}

## Found outside this area

- {a defect of the code, a wrong record that stays as it is, a text that was not asked for}

## Tried, and not checked

- {commands that ran, and on what}

- {what could not be verified}
```

## 적용과 확인

### 적용 방법

Replace each text in braces. Leave out a heading that has nothing below it.

### 확인 기준

Every row has the evidence of both sides, and the last heading says what was not tried.

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [Example](../examples/report.md)

### 외부 근거

No external source applies.
