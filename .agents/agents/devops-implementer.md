---
name: "devops-implementer"
description: "Use for CI/CD pipeline changes, GitHub Actions workflows, deployment configuration, environment governance, build optimization, and infrastructure-as-code tasks. Activate when the task targets .github/ or the root build configuration (package.json, *.config.*); it follows docs/05.operations policies but does not write them."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-DEVOPS-IMPLEMENTER"
---

# Antigravity Agent — devops-implementer

Read `.agents/roles/devops-implementer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
