---
name: "code-reviewer"
description: "Use for post-implementation code review, security review, logic validation, and spec compliance checks. Activate after implementation is complete and before a task is marked done. Read-only agent — reports issues, does not write code."
model: "inherit"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-CODE-REVIEWER"
---

# Antigravity Agent — code-reviewer

Read `.agents/roles/code-reviewer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-4-carbon-high`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
