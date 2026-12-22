---
name: "template-patcher"
description: "Patch Stage 99 contracts from frontend audit findings. Integrates boundary checks into the canonical Spec profile Behavior Contract and Acceptance Criteria."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-TEMPLATE-PATCHER"
---

# Antigravity Agent — template-patcher

Read `.agents/roles/template-patcher.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
