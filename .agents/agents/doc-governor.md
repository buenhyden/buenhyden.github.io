---
name: "doc-governor"
description: "SDLC compliance auditing, document information architecture and structure design, Stage 99 template patching, version/metadata consistency verdicts, link integrity, and metadata stewardship."
model: "inherit"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-DOC-GOVERNOR"
---

# Antigravity Agent — doc-governor

Read `.agents/roles/doc-governor.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-4-carbon-high`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
