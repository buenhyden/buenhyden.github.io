---
name: "requirements-author"
description: "Author durable product requirements and acceptance outcomes without prescribing solution design."
model: "inherit"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-REQUIREMENTS-AUTHOR"
---

# Antigravity Agent — requirements-author

Read `.agents/roles/requirements-author.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-4-neon-medium`. The `model` field above accepts only a tier, so
start the session with `agy --model` and this ID to run the Role on it.
