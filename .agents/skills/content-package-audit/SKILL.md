---
name: "content-package-audit"
description: "Audit the content package (published posts, config/content dictionary, tag registry and rendering profile, and the knowledge disclosure) against the site types and components that read it, then propose scope-approved patches to docs/99.templates. Use when they disagree - a PostMeta or RouteNode field the site reads that posts never carry, a route the indexer produces that no component renders, a taxonomy term the site cannot label, or a rendering profile key no reader uses. It audits and patches Stage 99 contracts; it does not change posts or site code."
metadata:
  title: "Content Package Audit Skill"
  version: "1.9.0"
  type: "governance/skill"
  status: "active"
  owner: "agent-evaluation-analyst"
  updated: "2026-12-15"
  artifact_id: "GOV-SKILL-CONTENT-PACKAGE-AUDIT"
---

# Content Package Audit Skill

## Trigger

### When to Use

This shared skill contract owns the `content-package-audit` procedure. `.claude/skills/content-package-audit` is a symlink to this folder, so this file is the only body and no provider copy exists.

- **Agents**: Agents routed through Stage 00 skills.
- **Paths**: `.agents/skills/content-package-audit/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

Purpose:

Detect mismatches between the content package and the site code that reads it, then propose
scope-approved patches to `docs/99.templates/`.

Trigger Tests:

Positive and negative trigger cases live in [`references/trigger-tests.md`](references/trigger-tests.md). Read them when changing the `description` or when this Skill fires on work it should decline.

### When Not to Use

- Do not change posts or the content package; they arrive only through a publication pull request.
- Do not change site code; a runtime fix goes to its implementer.
- Reviewing an incoming publication pull request is
  `publication-pull-request-review`.

## Procedure

### Steps

The boundary under audit: posts such as `content/entries/<key>/index.md` and `index.en.md`, the
files under `config/content/`, `src/generated/knowledge-disclosure.json`, the code that reads them
(`src/lib/posts.ts`, `src/lib/indexer.ts`, `src/lib/content/**`), the components, and the
`docs/99.templates/` contracts involved. A template patch also needs current scope approval for the
exact Stage 99 delta.

- Follow the docs stage-gate rules when promoting findings.

Team Setup:

| Agent                   | File                                       | Role              |
| :---------------------- | :----------------------------------------- | :---------------- |
| content-package-auditor | `.agents/roles/content-package-auditor.md` | Package audit     |
| template-patcher        | `.agents/roles/template-patcher.md`        | Template patching |
| qa-engineer             | `.agents/roles/qa-engineer.md`             | Boundary QA       |

Ordered Handoffs:

Follow the existing role output contracts: the read-only
[content-package-auditor](../../roles/content-package-auditor.md) returns
`handoff:auditor-findings` before
[template-patcher](../../roles/template-patcher.md) proposes the approved
Stage 99 patch. QA receives both the original boundary list and the actual
patch, then returns check results to the controller.

Each finding identifies producer path/field, reader path/assumption, observed
shape, expected contract, severity and supporting source or fixture. The patch
handoff names the exact template delta and unresolved findings. QA records
commands, exits, reviewed revision and checked/unchecked boundaries. Missing
producer evidence or required QA blocks completion; a label alone is insufficient.

Example: a post in `content/entries/<key>/index.md` carries `type` and `url`, while a component
derives its route from a retired folder. Trace the post through `posts.ts` and `indexer.ts` to the
component before calling it a mismatch. A needed content fix goes back to the source repository as
a new publication pull request; a site fix goes to its implementer; this workflow may only patch
approved Stage 99 contracts.

### Failure Handling

Failure Modes:

What this Skill is most likely to get wrong, and what the repository says when it
does. Each symptom below is a message or finding code a named check actually emits.

| Symptom                                                             | Cause                                                                                                                     | Resolution                                                                                                       |
| :------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------- |
| `DCP_PROFILE_MATCH  Tracked file has no matching document profile.` | A patch added a file under a governed tree that no profile claims.                                                        | Declare the profile in `docs/99.templates/registry.json`, or put the content in a document that already has one. |
| `STAGE99_TEMPLATE_FRONTMATTER` or `STAGE99_TEMPLATE_LIFECYCLE`      | A new Markdown template does not open with frontmatter, or its `status` is not an entry state of its profile's lifecycle. | Give the template the frontmatter its profile requires and a status the lifecycle admits.                        |
| Asked to change a post or `config/content/` to match the site       | Out of scope: the content package arrives only through a publication pull request.                                        | Report the mismatch and send it to the source repository as a request for a new publication pull request.        |

## Outputs

### Artifacts

`handoff:auditor-findings` from `content-package-auditor`, the
`template-patcher` patch handoff naming the exact template delta and unresolved
findings, the approved Stage 99 patch itself, and the QA check results returned
to the controller.

### Handoff

Related documents:

- [content-package-auditor](../../roles/content-package-auditor.md)
- [Agent operation](../../governance/agent-operation.md)

## Verification

### Checks

This Skill audits a boundary and patches Stage 99 contracts, so it is verified by the
checks that read both sides of that boundary:

```bash
node scripts/validation/validate-document-profiles.mjs --check
npm run typecheck
npm run verify:route-map
npm run validate:taxonomy-index
npm run test:unit
```

Only when this Skill's own definition or resources change:

```bash
node scripts/validation/validate-agent-imports.mjs
```

### Limits

The checks show that document profiles, reader types, the route map, the taxonomy index and unit
tests agree after the patch. Completion also needs producer evidence and the required QA result.
Content fixes go to the source repository and site fixes to their implementers.
