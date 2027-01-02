---
name: "test-design-patterns"
description: "Patterns for writing stable, purposeful tests with clear setup, assertions, and failure intent. Use when writing or reviewing tests for clarity and stability."
metadata:
  title: "Test Design Patterns"
  version: "1.5.3"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-TEST-DESIGN-PATTERNS"
---

# Test Design Patterns

## Trigger

### When to Use

This shared skill contract owns the `test-design-patterns` procedure. `.claude/skills/test-design-patterns` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
- **Paths**: `.agents/skills/test-design-patterns/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

The numeric limits in the example are illustrative, not a repository policy.
Pairwise coverage does not prove all higher-order interactions, and assertions
on internal implementation details do not replace checking an invalid input's
result or rejected effect. Inside the `test-automation` pipeline, qa-engineer
loads this skill; that pipeline keeps its strategy and review.

## Procedure

### Steps

- The observable contract under test and its risks.
- The consumer contract that sets the real limits.
- For a defect, its reproduction.

Take the observable contract and risks before choosing cases. Keep setup
explicit; control clocks and external responses instead of adding sleeps.

For a synthetic parser accepting an integer count from 1 through 10:

| Technique        | Cases                                  | Expected behavior                                         |
| ---------------- | -------------------------------------- | --------------------------------------------------------- |
| Equivalence      | 5, 0, 11, string, missing              | One valid class and each distinct invalid class           |
| Boundary         | 0, 1, 2, 9, 10, 11                     | Reject outside values; accept endpoints                   |
| State transition | Pending -> accepted; rejected -> retry | Assert allowed transitions and forbidden dependent action |
| Pairwise         | Format x locale x optional flag        | Cover every pair when exhaustive combinations are costly  |

The numeric limits above are illustrative, not a repository policy. Derive real
limits from the consumer contract. Pairwise coverage does not prove all
higher-order interactions; retain specific high-risk combinations separately.

### Failure Handling

When a test cannot name the failure it would detect, rework or drop it. When a
defect cannot be reproduced first, do not claim the fix is covered. Missing
branches and unobserved coverage are reported as such rather than closed.

## Outputs

### Artifacts

Test cases chosen by equivalence, boundary, state transition or pairwise
technique, each naming the failure it detects, and a report of executed cases,
missing branches and unobserved coverage. qa-engineer, or the requester outside
`test-automation`, consumes them.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

Name the failure each test would detect. For a defect, reproduce it first, apply
the fix, and show the test changes from failing to passing. Check an invalid
input's result or rejected effect rather than internal implementation details.
Report executed cases, missing branches and unobserved coverage honestly.

### Limits

Completion covers tests that each name their failure, a defect test shown
failing before the fix and passing after it, and an honest report of what was
not covered. The remaining coverage gaps go back to the test owner.
