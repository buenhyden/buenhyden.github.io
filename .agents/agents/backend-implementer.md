---
name: "backend-implementer"
description: "Server-side implementation, API development, and database integration."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-BACKEND-IMPLEMENTER"
---

# Antigravity Agent — backend-implementer

Read `.agents/roles/backend-implementer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier, so
start the session with `agy --model` and this ID to run the Role on it.
