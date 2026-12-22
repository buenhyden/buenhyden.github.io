---
name: "tech-reviewer"
description: "Review technical documentation for correctness, traceability, and implementation alignment."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-TECH-REVIEWER"
---

# Antigravity Agent — tech-reviewer

Read `.agents/roles/tech-reviewer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier, so
start the session with `agy --model` and this ID to run the Role on it.
