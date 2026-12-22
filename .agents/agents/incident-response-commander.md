---
name: "incident-response-commander"
description: "Owns a declared incident: response coordination, the incident record and postmortem, runbook use, and corrective-action routing."
model: "inherit"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-INCIDENT-RESPONSE-COMMANDER"
---

# Antigravity Agent — incident-response-commander

Read `.agents/roles/incident-response-commander.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-4-neon-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
