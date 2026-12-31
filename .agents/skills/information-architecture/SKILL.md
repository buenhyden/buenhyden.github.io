---
name: "information-architecture"
description: "Structure guidance for knowledge systems, docs navigation, categorization, and findability. Use when organizing navigation, categories or document structure."
metadata:
  title: "Information Architecture"
  version: "1.5.4"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-INFORMATION-ARCHITECTURE"
---

# Information Architecture

## Trigger

### When to Use

This shared skill contract owns the `information-architecture` procedure. `.claude/skills/information-architecture` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
- **Paths**: `.agents/skills/information-architecture/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

Do not replace the canonical taxonomy from intuition.

This skill proposes structure and relocates no files; a move is a separate,
approved change.

## Procedure

### Steps

An inventory of the artifacts in scope, the reader tasks they serve, their
current ownership and the current canonical taxonomy.

Take an inventory, reader tasks and current ownership. Separate four systems:
organization (grouping), labeling (names), navigation (routes) and search
(retrieval terms).

For an onboarding guide, map the reader journey as overview -> installation ->
first verified task -> troubleshooting, with reference material reachable when
needed. Use the repository README hierarchy for navigation rather than listing
all descendants at every level. Keep aliases in retrieval terms when useful;
one artifact should retain one canonical location and owner.

Use a small card sort only when category ambiguity affects findability: group
actual inventory titles by a stated reader task, record ambiguous cards and
compare with the current taxonomy. A proposed sitemap records node, parent,
reader purpose and canonical target. Tag governance records meaning, owner and
merge/deprecation condition; adding synonyms must not create competing types.

### Failure Handling

If the inventory or reader task is
missing, return a bounded discovery request; do not create folders or deploy a
search service as a substitute for an information design.

## Outputs

### Artifacts

A proposed sitemap (node, parent, reader purpose and canonical target), tag
governance records (meaning, owner and merge/deprecation condition) and, when a
card sort ran, its ambiguous cards compared with the current taxonomy. The
owner of the affected navigation or taxonomy decides whether to apply it.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

Walk three concrete questions through the proposed navigation, including one
failure/troubleshooting question. Check target existence, unambiguous labels and
whether search terms find the same owner.

### Limits

Completion covers a proposal whose three walk-through questions reach existing
targets through unambiguous labels. Applying it stays with the owner of the
affected README hierarchy or taxonomy.
