---
name: "devops-engineer"
description: "Operational controls, deployment policies and runbooks under docs/05.operations/**. Do NOT use for a declared incident and its records (use incident-response-commander) or for CI/CD workflows or build configuration (use devops-implementer)."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-DEVOPS-ENGINEER"
---

# Antigravity Agent — devops-engineer

Read `.agents/roles/devops-engineer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
