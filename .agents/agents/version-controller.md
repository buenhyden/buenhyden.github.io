---
name: "version-controller"
description: "Maintain version metadata, document revision notes, and document status and consistency verdicts for governed outputs."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-VERSION-CONTROLLER"
---

# Antigravity Agent — version-controller

Read `.agents/roles/version-controller.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.
