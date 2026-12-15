---
name: public-boundary-guard
description: "Refuse drafts, private paths, personal addresses, secret-like values and source-only terms in any change before it becomes public."
model: opus
effort: medium
tools: Read, Glob, Grep
disallowedTools: Write, Edit, MultiEdit, NotebookEdit, Bash, Agent
artifact_id: GOV-CLAUDE-ROLE-PUBLIC-BOUNDARY-GUARD
---

# Claude Agent — public-boundary-guard

Read `.agents/roles/public-boundary-guard.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.
