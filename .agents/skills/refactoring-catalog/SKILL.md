---
name: "refactoring-catalog"
description: "Small behavior-preserving refactoring directions. Use when asked to refactor or deduplicate code, or when a review finds a code quality issue."
metadata:
  title: "Refactoring Catalog"
  version: "1.5.4"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-REFACTORING-CATALOG"
---

# Refactoring Catalog

## Trigger

### When to Use

This shared skill contract owns the `refactoring-catalog` procedure. `.claude/skills/refactoring-catalog` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
- **Paths**: `.agents/skills/refactoring-catalog/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

Do not introduce a general framework for one use or remove unrelated code while
addressing a finding. Review-only work does not edit code or claim an
implementation result. Inside the `code-reviewer` pipeline,
architecture-reviewer and performance-analyst load this catalog; that
pipeline's review domains and final verdict stay with it.

## Procedure

### Steps

- A concrete finding and its affected callers.
- The existing behavior checks for those callers.
- Authorization to edit, when the change is to be applied rather than
  recommended.

Take a concrete finding, affected callers and existing behavior checks. Recommend
a small behavior-preserving change, or explain why no refactor is justified.

| Observed symptom                             | Candidate                             | Risk                                           | Evidence                               |
| -------------------------------------------- | ------------------------------------- | ---------------------------------------------- | -------------------------------------- |
| Same validation rule diverges in two callers | Extract the shared rule               | Accidentally erase a caller-specific exception | Both callers' valid and invalid cases  |
| Function mixes parsing and side effects      | Separate pure decision from execution | Changed ordering or error propagation          | Existing failure and side-effect tests |
| Primitive values confuse two domains         | Narrow names/types at the boundary    | Compatibility break for consumers              | Type checks plus caller contract tests |

Example: two paths differ only in a shared containment check. Extract that
check only after a symlink/traversal regression reproduces the inconsistency;
retain each caller's output/error contract. Do not introduce a general framework
for one use or remove unrelated code while addressing the finding.

### Failure Handling

When no regression reproduces the inconsistency, do not extract the shared
rule; explain why no refactor is justified. When the before and after checks
disagree on outputs or failure handling, the change is not behavior-preserving
and stops there. Without authorization to edit, report the recommendation and
its unexecuted checks to the requester.

## Outputs

### Artifacts

The symptom, locations, proposed delta, compatibility risk and exact checks,
with before/after results when an authorized edit ran. Inside `code-reviewer`,
architecture-reviewer and performance-analyst use these for observed symptoms,
behavior-preserving changes, caller risk and regression evidence.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

Return symptom, locations, proposed delta, compatibility risk and exact checks.
Run the smallest behavioral checks before and after an authorized edit; compare
outputs and failure handling. Review-only work reports the recommendation and
unexecuted checks, never a claimed implementation result.

### Limits

Completion covers a recommendation, or an authorized edit, whose smallest
behavioral checks ran before and after with matching outputs and failure
handling. Unexecuted checks stay listed; the reviewer that loaded the catalog,
or the code owner, decides whether to apply the change.
