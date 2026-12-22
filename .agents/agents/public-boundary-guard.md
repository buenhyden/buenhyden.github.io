---
name: "public-boundary-guard"
description: "Refuse drafts, private paths, personal addresses, secret-like values and source-only terms in any change before it becomes public."
model: "inherit"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-PUBLIC-BOUNDARY-GUARD"
---

# Antigravity Agent — public-boundary-guard

Read `.agents/roles/public-boundary-guard.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-4-carbon-high`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
