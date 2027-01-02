---
name: "request-codification-review"
description: "Periodically (weekly by default in workspace-profile.yaml) analyze accumulated request-briefs, clarification Q&A, review findings, and hook block logs to propose recurring pattern codification into 0-token native guards, merged or new Skills, conditional rules, or governance policies, while flagging rules unused for 30+ days for pruning."
metadata:
  title: "Request Codification Review"
  version: "1.0.0"
  type: "governance/skill"
  status: "active"
  owner: "agent-runtime-engineer"
  updated: "2027-01-02"
  artifact_id: "GOV-SKILL-REQUEST-CODIFICATION-REVIEW"
---

# Request Codification Review

## Trigger

### When to Use

Use this Skill on the periodic cadence declared in `workspace-profile.yaml` (`periodic_request_codification.cadence: "weekly"`) or on demand after repeated review feedback or hook blocks. `.claude/skills/request-codification-review` is a rendered mirror generated from this folder without symlinks; never edit the mirror directly.

- **Agents**: `agent-runtime-engineer`, `doc-governor`, or the coordinating session.
- **Paths**: `.agents/skills/request-codification-review/SKILL.md`
- **Tasks**: Weekly or ad-hoc review of recurring request patterns and stale rule pruning.

### When Not to Use

- One-off task plans or single-occurrence incidents that have not met `min_recurrence_threshold` (`2`).
- Direct policy meaning changes without an approved Spec (`docs/00.workspace/03.process/0002-document-lifecycle.md`).

## Procedure

### Steps

1. Read [Codification Policy](./references/policy.md) to confirm recurrence thresholds, promotion priority (`0-token native guard -> merge existing skill -> new skill -> conditional rule -> governance`), and the 30-day stale-rule pruning threshold.
2. Run the self-contained analyzer [codification-review.mjs](./scripts/codification-review.mjs) against `.workspace-sessions/` and `.agents/rules/` to list recurring codification candidates and stale rules.
3. For every candidate reaching `min_recurrence_threshold` (`2`), check whether an existing guard or Skill already owns the concern before creating a new artifact.
4. Draft the periodic summary following [Report Form](./assets/report.md) (see [Report Example](./examples/report.md)) and hand off approved codification candidates to the owning Role with regression Eval coverage.

### Failure Handling

- If `.workspace-sessions/` is absent or unreadable, report the missing input path and exit without fabricating recurring patterns.
- If a candidate lacks reproducible evidence or falls below `min_recurrence_threshold` (`2`), keep it in observation rather than adding permanent rules.
- Never delete or edit protected governance rules automatically during analysis; record pruning proposals for operator or owning-Role review.

## Outputs

### Artifacts

- Periodic codification and stale-rule pruning proposal formatted with [Report Form](./assets/report.md) (see [Report Example](./examples/report.md)).
- Machine-readable JSON output from [codification-review.mjs](./scripts/codification-review.mjs) listing recurring candidates and stale rules.

### Handoff

- Route accepted 0-token guard or Skill changes to `agent-runtime-engineer` and governance documentation updates to `doc-governor` through the owning Spec/Task.
- Reference [Codification Policy](./references/policy.md) for promotion order and removal criteria.

## Verification

### Checks

- Run `npx vitest run .agents/skills/request-codification-review/scripts/codification-review.test.mjs`, `node scripts/validation/validate-agent-imports.mjs`, and `npm run validate:docs`.
- Confirm zero one-off plans enter permanent rules and every proposed rule has a deterministic check or measurable removal criterion.

### Limits

- The analyzer only inspects local `.workspace-sessions/` briefs and `.agents/rules/` files; it does not read external issue trackers or automatically open PRs.
- Frequency counts surface recurring signals, not priority; human or owning-Role judgment is still required before promoting or pruning a rule.
