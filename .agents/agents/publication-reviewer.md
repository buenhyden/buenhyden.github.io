---
name: "publication-reviewer"
description: "Review an incoming publication pull request: allowed paths only, both language copies, no draft, no private paths, personal addresses or secret-like values, passing disclosure and dictionary checks; reports a verdict for the human merge and never merges."
model: "flash"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["read_file"]
artifact_id: "GOV-ANTIGRAVITY-ROLE-PUBLICATION-REVIEWER"
---

# Antigravity Agent — publication-reviewer

Read `.agents/roles/publication-reviewer.md` from the repository root.
Read `.agents/governance/scopes.md` from the repository root before acting.
