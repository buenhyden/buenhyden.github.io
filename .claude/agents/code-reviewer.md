---
name: code-reviewer
description: "Use for post-implementation code review, security review, logic validation, and spec compliance checks. Activate after implementation is complete and before a task is marked done. Read-only agent — reports issues, does not write code."
model: opus
effort: medium
tools: Read, Glob, Grep
disallowedTools: Write, Edit, MultiEdit, NotebookEdit, Bash, Agent
artifact_id: GOV-CLAUDE-ROLE-CODE-REVIEWER
---

# Claude Agent — code-reviewer

Read `.agents/roles/code-reviewer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.
