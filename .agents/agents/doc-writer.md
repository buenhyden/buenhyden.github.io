---
name: "doc-writer"
description: "Use for writing technical guides under docs/05.operations/01.guides/**, and policy or runbook prose when the controller assigns it (devops-engineer owns their content). Activate when the task involves creating or updating technical documentation after a feature is stabilized. Do NOT use for content/ blog posts, which arrive only by publication pull request."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-DOC-WRITER"
---

# Antigravity Agent — doc-writer

Read `.agents/roles/doc-writer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
