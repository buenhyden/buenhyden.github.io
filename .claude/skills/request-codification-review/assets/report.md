---
title: "Report Form: request-codification-review"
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

# Report Form: request-codification-review

## 문서 개요

### 목적과 독자

Standard output template for weekly `request-codification-review` summaries.

### 책임과 적용 범위

Defines report structure only; thresholds live in [Policy](../references/policy.md).

## 내용 계약

### 입력과 전제

Run `node .agents/skills/request-codification-review/scripts/codification-review.mjs` first.

### 본문과 규칙

#### When To Read This

At Step 4 of [SKILL.md](../SKILL.md) when preparing the review summary.

##### Template

```markdown
# Weekly Request Codification Review

- Briefs scanned: <N>
- Recurrence threshold: >= 2
- Stale-rule prune window: >= 30 days

## Promotion Candidates

| Pattern   | Occurrences | Recommended Layer | Merge Target or Owner | Regression Test |
| :-------- | ----------: | :---------------- | :-------------------- | :-------------- |
| <pattern> |     <count> | `<layer>`         | <target>              | <test>          |

## Stale Rule Prune Candidates

- `<rule-path>` (last triggered: <date>) -> keep (security invariant) / prune
```

## 적용과 확인

### 적용 방법

Fill every section and omit one-off items below threshold.

### 확인 기준

Every promoted row names a concrete owner and deterministic test.

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [Report Example](../examples/report.md)

### 외부 근거

No external source applies.
