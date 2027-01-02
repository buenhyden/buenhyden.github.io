---
title: "Report Example: request-codification-review"
version: "1.0.0"
type: "governance/skill-reference"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-02"
skill: "request-codification-review"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Phase 2B common standard synchronization (2027-01-02)"
---

# Report Example: request-codification-review

## 문서 개요

### 목적과 독자

Illustrative example of a completed weekly `request-codification-review` summary.

### 책임과 적용 범위

Synthetic example only; not live repository evidence.

## 내용 계약

### 입력과 전제

Read [Report Form](../assets/report.md) first.

### 본문과 규칙

#### When To Read This

When calibrating detail level for Step 4 of [SKILL.md](../SKILL.md).

##### Example

```markdown
# Weekly Request Codification Review

- Briefs scanned: 6
- Recurrence threshold: >= 2
- Stale-rule prune window: >= 30 days

## Promotion Candidates

| Pattern                                           | Occurrences | Recommended Layer      | Merge Target or Owner                          | Regression Test |
| :------------------------------------------------ | ----------: | :--------------------- | :--------------------------------------------- | :-------------- |
| Reject unbounded `**/*` touch paths in task files |           3 | `0-token-native-guard` | `scripts/validation/validate-atomic-tasks.mjs` | `GE-018`        |

## Stale Rule Prune Candidates

- None.
```

## 적용과 확인

### 적용 방법

Match the conciseness and deterministic-test link shown above.

### 확인 기준

No synthetic example values leak into live reports.

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [Report Form](../assets/report.md)

### 외부 근거

No external source applies.
