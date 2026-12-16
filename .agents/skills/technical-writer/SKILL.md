---
name: "technical-writer"
description: "Full pipeline for producing technical documentation. An agent team collaborates to cover structure design, body writing, diagrams, technical review, and version management — all in sequence. Use for requests like 'write technical documentation', 'create an API guide', 'write a user manual', 'produce architecture documentation', 'update technical docs', or 'revise and version the guide'. Triggers on: technical docs, API docs, user guides, runbooks, architecture documents."
metadata:
  title: "Technical Writer — Technical Documentation Pipeline"
  version: "1.6.2"
  type: "governance/skill"
  status: "active"
  owner: "agent-evaluation-analyst"
  updated: "2026-12-15"
  artifact_id: "GOV-SKILL-TECHNICAL-WRITER"
---

# Technical Writer — Technical Documentation Pipeline

## Trigger

### When to Use

This shared skill contract owns the `technical-writer` procedure. `.claude/skills/technical-writer` is a symlink to this folder, so this file is the only body and no provider copy exists.

- **Agents**: Agents routed through Stage 00 skills.
- **Paths**: `.agents/skills/technical-writer/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

Do not author a new document when the documentation-impact table shows that an
existing owner already covers the meaning; update that owner instead. Within
`docs/**`, do not invent a generic fallback path outside the matching owner:
`docs/00.workspace` (workspace policy), Stage 01, 02, 03, 05 or 90, or
`docs/99.templates` (templates). The
[documentation policy](../../../docs/00.workspace/03.process/0003-documentation.md#stage-ownership)
owns that table. Durable product rules are not left in a temporary `docs/02` or
`docs/03` package; update the existing owner file when one exists. Do not skip the independent technical review, create a
backup scratch root, or fabricate inter-agent communication that did not happen.
Persisting the final document belongs to the controller at the router-selected
owner, not to an agent in this team.

## Procedure

### Steps

- The user request: document type, scope, audience and constraints.
- User-provided source material, and the source code or specs tech-reviewer
  reads directly.
- The requested output owner, the existing canonical document and any handoffs
  still active in the current task, inspected in Phase 0.
- The documents the change obliges and their current owners, from
  `../../prompts/documentation-impact.md`.
- The selected profile and existing version that version-controller reads.

Each agent in this team loads its own skill when performing specialized sub-tasks:

- info-architect → `information-architecture` skill
- doc-writer → `api-doc-standards`, `code-example-patterns` skills
- diagram-maker → `diagram-patterns` skill
- tech-reviewer → reads source code or specs directly
- version-controller → applies semantic versioning conventions

| Artifact            | From → To                                        | Handoff                            |
| ------------------- | ------------------------------------------------ | ---------------------------------- |
| Structure outline   | info-architect → doc-writer                      | `handoff:document-structure`       |
| Body draft          | doc-writer → diagram-maker                       | `handoff:document-draft`           |
| Draft with diagrams | diagram-maker → tech-reviewer                    | `handoff:draft-with-diagrams`      |
| Review findings     | tech-reviewer → (doc-writer if CRITICAL or HIGH) | `handoff:technical-review`         |
| Final document      | version-controller → approved owner              | `handoff:final-technical-document` |

Execution Mode:

Execute the selected phases inline or with eligible registered agents. Preserve
phase order and independent technical review. Each executor returns the existing
structured handoff. A targeted request to another Role goes through the
runtime's agent-messaging feature where one exists; otherwise the executor
returns it to the controller, which routes it. Never fabricate inter-agent
communication that did not happen.

| Scale        | Trigger                               | Adjustment                                                          |
| ------------ | ------------------------------------- | ------------------------------------------------------------------- |
| **Quick**    | Single-section update, < 500 words    | Skip diagram production unless requested; carry the draft to review |
| **Standard** | Full document, 1–10 sections          | Run all phases                                                      |
| **Extended** | Multi-document set or large reference | Run phases per document chunk; merge in Phase 5                     |

Agent Composition:

| Agent              | File                                  | Role                                    | Model    |
| ------------------ | ------------------------------------- | --------------------------------------- | -------- |
| info-architect     | `.agents/roles/info-architect.md`     | Document structure and hierarchy design | Registry |
| doc-writer         | `.agents/roles/doc-writer.md`         | Body drafting and prose                 | Registry |
| diagram-maker      | `.agents/roles/diagram-maker.md`      | Visual diagrams (Mermaid)               | Registry |
| tech-reviewer      | `.agents/roles/tech-reviewer.md`      | Technical accuracy review               | Registry |
| version-controller | `.agents/roles/version-controller.md` | Version metadata and change log         | Registry |

Exact models and reasoning settings are selected by the shared model-routing
registry; this composition table owns Role responsibilities only.

Before info-architect designs a structure, resolve which documents the change
obliges and who currently owns each one through
[`../../prompts/documentation-impact.md`](../../prompts/documentation-impact.md).
A new document is authored only when that table shows no existing owner covers
the meaning.

Workflow:

Phase 0: Context Check:

Before assembling the team, inspect the requested output owner, existing
canonical document, and any handoffs still active in the current task:

- **No current handoffs or existing target** → full pipeline from Phase 1.
- **Existing target + partial update** → invoke only the affected agent(s).
- **New input supersedes current handoffs** → discard the superseded handoffs and run the required phases again; never create a backup scratch root.

Phase 1: Structure Design (info-architect):

Input: user request (document type, scope, audience, constraints).

Tasks:

1. Identify the document type (API reference, user guide, runbook, architecture doc, etc.).
2. Define the reader persona and knowledge level.
3. Design the heading hierarchy and section order.
4. Identify which sections require diagrams.
5. Return `handoff:document-structure` with purpose notes per section.

Output: `handoff:document-structure`

Phase 2: Body Draft (doc-writer):

Input: `handoff:document-structure` + user-provided source material.

Tasks:

1. Write prose for every section in the structure plan.
2. Insert code examples, parameter tables, and configuration snippets where specified.
3. Mark diagram placeholders with `<!-- DIAGRAM: [description] -->`.
4. Return `handoff:document-draft`.

Output: `handoff:document-draft`

Phase 3: Diagram Production (diagram-maker):

Input: `handoff:document-draft` (scan for `<!-- DIAGRAM: ... -->` markers).

Tasks:

1. Generate a Mermaid diagram for each placeholder.
2. Replace each placeholder with the rendered Mermaid block.
3. Return `handoff:draft-with-diagrams`.

If no placeholders exist and diagrams are not requested, pass the accepted body
unchanged as `handoff:draft-with-diagrams`, recording "No diagrams required."
If diagrams are unselected but placeholders remain, stop and return to the body
owner: remove the unnecessary placeholders with a complete prose explanation or
confirm diagram scope. Re-review the corrected draft before advancing. Explicitly
requested diagrams still require production and review, even without placeholders.
This preserves downstream inputs without claiming unresolved diagrams are done.

Output: `handoff:draft-with-diagrams`

Phase 4: Technical Review (tech-reviewer):

Input: `handoff:draft-with-diagrams`.

Tasks:

1. Verify technical accuracy of all statements, commands, and code snippets.
2. Check that diagrams match the prose.
3. Flag implementation-alignment gaps, missing edge cases, and incorrect assumptions.
4. Return `handoff:technical-review` as a structured findings list (CRITICAL / HIGH / MEDIUM / LOW per finding, with the verdict that follows from them by `.agents/prompts/review-change.md`).
5. If there is no CRITICAL or HIGH finding: approve and pass the draft unchanged.
6. If a CRITICAL or HIGH finding exists: send findings to doc-writer as a targeted request for corrections, then re-review.

Output: `handoff:technical-review` + updated `handoff:draft-with-diagrams`

Phase 5: Version Metadata (version-controller):

Input: approved `handoff:draft-with-diagrams` + `handoff:technical-review`.

Tasks:

1. Read the selected profile and existing version; propose the required semantic increment.
2. Generate a change log entry summarizing what was added, changed, or removed.
3. Apply only profile-required metadata; never add an unsupported author placeholder.
4. The controller persists the accepted final document at the router-selected owner. Within `docs/**`,
   choose the matching Stage 01, 02, 03, 05, or 90 profile; do not invent a
   generic fallback path.

Output: the approved canonical target plus `handoff:final-technical-document`

Examples:

**Normal flow:**

> "Write API reference documentation for the `/posts` endpoint. It accepts GET with optional `tag` and `limit` query params, returns a paginated JSON array of posts."

Expected: structure outline → draft with parameter table → no diagrams → review pass → versioned output.

**Error flow:**

> "Update the deployment runbook." (no source material provided)

Expected: doc-writer marks all content-dependent sections as `[MISSING: ...]` and reports gaps to the user before Phase 4.

### Failure Handling

- **Structure ambiguity**: info-architect requests clarification from the user before proceeding. Do not guess the document type.
- **Missing source material**: doc-writer notes gaps as `[MISSING: description]` placeholders rather than fabricating content.
- **Diagram render failure**: diagram-maker falls back to an ASCII block and marks it `<!-- DIAGRAM FALLBACK -->`.
- **CRITICAL or HIGH findings unresolved after 2 iterations**: tech-reviewer escalates to the user with a summary of outstanding issues.
- **Version conflict**: version-controller reads the existing version header (if any) and increments rather than resetting.

Resume Boundary:

Apply [the common resume decision](../../governance/agent-operation.md#resume-decision)
at provider/session or write-owner transitions. It invokes the handoff validation
Skill and stops writes on exits 3/4/2; PASS preserves this procedure's own gates.

Retain Quick, Standard or Extended mode and the document owner. Missing source material or required technical review blocks completion; the version phase does not resolve those gaps.

## Outputs

### Artifacts

- The phase handoffs `handoff:document-structure`, `handoff:document-draft`,
  `handoff:draft-with-diagrams` and `handoff:technical-review`, each consumed by
  the next agent in the handoff table.
- The approved canonical target plus `handoff:final-technical-document`, passed
  from version-controller to the approved owner and persisted by the controller.
- `[MISSING: ...]` gaps and unresolved CRITICAL or HIGH findings reported to the
  user.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

These checks prove the persisted technical document:

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-document-profiles.mjs --check
```

Only when this Skill's own definition, resources or projection change:

```bash
node scripts/validation/validate-agent-imports.mjs
node --test tests/runtime/skill-discovery-contract.test.mjs tests/runtime/skill-lane-contracts.test.mjs
```

### Limits

Completion covers a final document that passed technical review with no open
CRITICAL or HIGH finding, carries profile-required version metadata and passes
the checks above. Missing source material or a required review still open blocks
completion. The approved owner receives `handoff:final-technical-document`, and
the controller persists the document at the router-selected owner.
