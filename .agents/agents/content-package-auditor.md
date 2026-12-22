---
name: "content-package-auditor"
description: "Read-only audit of the content package against the types and components that read it: frontmatter fields, route map, taxonomy and rendering profile. Reports alignment, gaps and mismatches."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-CONTENT-PACKAGE-AUDITOR"
---

# Antigravity Agent — content-package-auditor

Read `.agents/roles/content-package-auditor.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.

Assigned model: `gemini-helium-medium`. The `model` field above accepts only a tier, so
start the session with `agy --model` and this ID to run the Role on it.
