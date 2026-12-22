---
name: "qa-engineer"
description: "Own test strategy, test implementation, focused execution, integration and boundary checks, risk-based coverage interpretation, and reproducible QA evidence."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-QA-ENGINEER"
---

# Antigravity Agent — qa-engineer

Read `.agents/roles/qa-engineer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
