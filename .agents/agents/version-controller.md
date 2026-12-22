---
name: "version-controller"
description: "Verdicts on version metadata, revision notes, status and consistency of a governed document set before it closes; revisions go back to their authors."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-VERSION-CONTROLLER"
---

# Antigravity Agent — version-controller

Read `.agents/roles/version-controller.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
