---
name: "diagram-maker"
description: "Create diagrams that clarify architecture, process flow, and technical explanations in governed docs."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-DIAGRAM-MAKER"
---

# Antigravity Agent — diagram-maker

Read `.agents/roles/diagram-maker.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier, so
start the session with `agy --model` and this ID to run the Role on it.
