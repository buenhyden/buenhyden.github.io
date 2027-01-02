---
title: "Policy: request-codification-review"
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

# Policy: request-codification-review

## 문서 개요

### 목적과 독자

Reference thresholds and anti-bloat criteria for sessions executing `request-codification-review`.

### 책임과 적용 범위

Defines cadence, recurrence threshold, promotion layer priority, and stale-rule pruning criteria aligned with `workspace-profile.yaml`.

## 내용 계약

### 입력과 전제

Read [SKILL.md](../SKILL.md) and root `workspace-profile.yaml` first.

### 본문과 규칙

#### When To Read This

Before running weekly or ad-hoc codification triage.

##### Thresholds and Promotion Order

1. **Cadence**: `weekly` (configured in `workspace-profile.yaml`, matching this static-site repository's commit cadence and weekly maintenance cycles).
2. **Recurrence Gate**: Only promote patterns observed at least `2` times (`min_recurrence_threshold: 2`) across distinct briefs, review findings, or hook blocks.
3. **Layer Priority (Zero-Token First)**:
   1. `0-token-native-guard` (Node 26 ESM lint/hook/validator check)
   2. `skill-merge-or-new` (extend an existing Skill before creating a new one)
   3. `conditional-rule` (path-scoped rule under `.agents/rules/`)
   4. `governance-policy` (Stage 00 policy/ADR via approved Spec)
4. **Stale Rule Pruning**: Any rule or hook not triggered for `>= 30` days (`stale_rule_prune_days: 30`) is flagged for removal review unless it is a permanent security invariant.
5. **Regression Gate**: Every codified guard or Skill update must add a deterministic Golden Eval or unit test case.

## 적용과 확인

### 적용 방법

Apply the priority list during Step 3 of [SKILL.md](../SKILL.md).

### 확인 기준

```bash
npm run test:unit
node scripts/validation/validate-workspace-profile.mjs
```

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [Report Form](../assets/report.md)

### 외부 근거

No external source applies.
