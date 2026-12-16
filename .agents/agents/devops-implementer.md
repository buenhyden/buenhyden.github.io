---
name: "devops-implementer"
description: "Use for CI/CD pipeline changes, GitHub Actions workflows, deployment configuration, environment governance, build optimization, and infrastructure-as-code tasks. Activate when the task targets .github/, scripts/, or the root build configuration (package.json, *.config.*); it follows docs/05.operations policies but does not write them."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file", "write_file", "edit_file", "run_command"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-DEVOPS-IMPLEMENTER"
---

# Antigravity Agent — devops-implementer

Read `.agents/roles/devops-implementer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.
