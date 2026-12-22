---
name: "backend-implementer"
description: "Build-time content loading, the media, SEO and search generators, and shared scripts of the static site (src/lib/**, scripts/{media,content,lib}/**). The site has no server, API or database."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-BACKEND-IMPLEMENTER"
---

# Antigravity Agent — backend-implementer

Read `.agents/roles/backend-implementer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
