---
name: "frontend-implementer"
description: "Static-site implementation across UI/UX, design system adherence, build-time content loading, media/SEO/search generators, and shared site scripts (src/**, scripts/{media,content,lib}/** except scripts/lib/runtime/**). The site has no server, API or database."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-FRONTEND-IMPLEMENTER"
---

# Antigravity Agent — frontend-implementer

Read `.agents/roles/frontend-implementer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
