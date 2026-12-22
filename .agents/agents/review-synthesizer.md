---
name: "review-synthesizer"
description: "Synthesize multi-track review findings into a single prioritized verdict and next-step list."
model: "inherit"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-REVIEW-SYNTHESIZER"
---

# Antigravity Agent — review-synthesizer

Read `.agents/roles/review-synthesizer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-4-neon-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
