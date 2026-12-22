---
name: "accessibility-auditor"
description: "WCAG-aligned accessibility review, keyboard-flow checks, semantic UI evidence, and assistive-technology findings."
model: "inherit"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-ACCESSIBILITY-AUDITOR"
---

# Antigravity Agent — accessibility-auditor

Read `.agents/roles/accessibility-auditor.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-4-carbon-high`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
