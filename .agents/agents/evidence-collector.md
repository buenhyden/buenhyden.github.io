---
name: "evidence-collector"
description: "Reproducible logs, screenshots, command output, browser evidence, and validation packet collection."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-EVIDENCE-COLLECTOR"
---

# Antigravity Agent — evidence-collector

Read `.agents/roles/evidence-collector.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-4-hydrogen-low`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
