---
title: "Issue Example: template-feedback"
version: "0.1.3"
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

# Issue Example: template-feedback

## 문서 개요

### 목적과 독자

Reference example showing the expected conciseness and evidence quality for a `template-feedback` issue.

### 책임과 적용 범위

Synthetic illustrative example only; not an active defect report.

## 내용 계약

### 입력과 전제

Read [Issue Form](../assets/issue.md) first.

### 본문과 규칙

#### When To Read This

When calibrating level of detail alongside [Issue Form](../assets/issue.md).

##### Example

Title: `[TEMPLATE] Link validator skips filenames containing spaces`

```markdown
## Problem

The document link validator splits Git file output on whitespace, skipping files whose names contain spaces and silently passing broken links inside them.

## Evidence

Reproduced on release v1.2.0 in an isolated temporary repository on 2026-01-05 with two files containing the same broken link.

| File Name    | Validator Output |
| ------------ | ---------------- |
| `note.md`    | 1 broken link    |
| `my note.md` | PASS             |

Splitting `git ls-files` on whitespace caused the skip. Switching to `git ls-files -z` resolved the defect.

## Proposal

- Read tracked paths with `git ls-files -z` and split on NUL (`\0`).
- Add a regression test with a filename containing spaces.

## Not Verified

- Filenames containing embedded newline characters.
```

##### Why This Works

- Covers one single root cause.
- Includes release version, date, reproduction method, and observed table.
- Explicitly states what was not verified.

## 적용과 확인

### 적용 방법

Follow the structure and evidence precision without copying synthetic wording.

### 확인 기준

Verify any drafted issue against the three criteria above.

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [Issue Form](../assets/issue.md)

### 외부 근거

No external source applies.
