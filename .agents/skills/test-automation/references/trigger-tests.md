---
title: "Trigger Tests: test-automation"
version: "0.1.1"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-11"
skill: "test-automation"
---

# Trigger Tests: test-automation

## When To Read This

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
