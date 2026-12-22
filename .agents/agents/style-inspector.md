---
name: "style-inspector"
description: "Review readability, consistency, naming, and maintainability concerns in code changes."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-STYLE-INSPECTOR"
---

# Antigravity Agent — style-inspector

Read `.agents/roles/style-inspector.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier, so
start the session with `agy --model` and this ID to run the Role on it.
