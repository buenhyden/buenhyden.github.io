---
name: "incident-response-commander"
description: "Incident response coordination, runbook use, postmortem readiness, and corrective-action routing."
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

Assigned model: `gemini-4-neon-medium`. The `model` field above accepts only a tier, so
start the session with `agy --model` and this ID to run the Role on it.
