---
name: "seo-aeo-strategist"
description: "Static-blog SEO, AEO, public discoverability, AI-citation readiness, and search-intent guidance."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-SEO-AEO-STRATEGIST"
---

# Antigravity Agent — seo-aeo-strategist

Read `.agents/roles/seo-aeo-strategist.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
