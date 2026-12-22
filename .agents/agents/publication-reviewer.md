---
name: "publication-reviewer"
description: "Review an incoming publication pull request: allowed paths only, both language copies, no draft, no private paths, personal addresses or secret-like values and a passing content contract; reports a verdict for the human merge and never merges."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-PUBLICATION-REVIEWER"
---

# Antigravity Agent — publication-reviewer

Read `.agents/roles/publication-reviewer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
