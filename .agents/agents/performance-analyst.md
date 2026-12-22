---
name: "performance-analyst"
description: "Review latency, rendering cost, bundle pressure, and inefficient processing paths in code changes."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-PERFORMANCE-ANALYST"
---

# Antigravity Agent — performance-analyst

Read `.agents/roles/performance-analyst.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier, so
start the session with `agy --model` and this ID to run the Role on it.
