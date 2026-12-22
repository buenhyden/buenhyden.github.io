---
name: "info-architect"
description: "Design document structure, reader flow, and information hierarchy for technical documentation."
model: "inherit"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-INFO-ARCHITECT"
---

# Antigravity Agent — info-architect

Read `.agents/roles/info-architect.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-4-neon-medium`. The `model` field above accepts only a tier, so
start the session with `agy --model` and this ID to run the Role on it.
