---
name: "code-example-patterns"
description: "Patterns for writing short, correct, and traceable code examples in technical documentation. Use when adding or reviewing code examples in documentation or posts."
metadata:
  title: "Code Example Patterns"
  version: "1.6.6"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-02"
  artifact_id: "GOV-SKILL-CODE-EXAMPLE-PATTERNS"
---

# Code Example Patterns

## Trigger

### When to Use

This shared skill contract owns the `code-example-patterns` procedure. `.claude/skills/code-example-patterns` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
- **Paths**: `.agents/skills/code-example-patterns/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

Do not call an example verified because its syntax looks plausible or a
governance lint passed, and do not recommend lexical normalization as a
security guard. Do not install dependencies or change configuration just to
validate a short example. Inside the `technical-writer` pipeline, doc-writer
loads this skill when drafting code examples; that pipeline keeps its phase order
and approvals.

## Procedure

### Steps

- The target runtime and the reader task the example serves.
- Where the example lives: repository documentation under `docs/**` and
  `README.md` files is edited here; a published post under `content/**` is
  reviewed only, and its fix is requested from the post's source so it arrives
  with the next publication pull request.
- The source contract the example demonstrates, such as
  [the resource validator](../../../scripts/lib/runtime/skill-resource-graph.mjs)
  for a security example.

Take the target runtime, reader task and source contract. Keep one behavior per
example; give inputs, expected output and a command the reader can reproduce.
Label illustrative snippets and placeholders. Never call an example verified
because its syntax looks plausible or a governance lint passed.

Worked example: lexical path handling:

Repository scripts use Node path utilities. This standalone example needs no
package installation and demonstrates only lexical normalization:

```bash
node --input-type=module -e 'import { posix } from "node:path"; console.log(posix.normalize("docs/./guide.md"));'
```

Expected output: `docs/guide.md`. This does not prove containment: `..` and
symlinks require separate validation. For security examples, connect the sample
to the actual boundary, such as [the resource validator](../../../scripts/lib/runtime/skill-resource-graph.mjs),
and exercise rejection cases rather than recommending normalization as a guard.

### Failure Handling

When the snippet's stdout or exit differs from the stated result, the example is
not verified; correct the example or its stated result before handing it on.
When execution requires unavailable tools, data or permission, stop at that
point and state the example as unexecuted, with the reason.

## Outputs

### Artifacts

- One example per behavior with its inputs, expected output and a command the
  reader can reproduce; illustrative snippets and placeholders are labelled.
- The execution result, or the unexecuted status and its reason. The document
  author, or doc-writer inside `technical-writer`, consumes it.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

Execute the exact snippet in the documented runtime and compare stdout/exit
with the stated result. Include one relevant failure or limitation. If execution
requires unavailable tools, data or permission, state unexecuted and why; do not
install dependencies or change configuration just to validate a short example.

When a change affects how the site renders code blocks in posts, check the
rendering separately from the example. `npm run test:integration` covers sanitized,
dual-theme code blocks; copy buttons and wrapping have no automated check and need
a browser look.

### Limits

Completion covers each example executed in its documented runtime with stdout
and exit compared against the stated result, plus one relevant failure or
limitation; an example that could not run stays labelled unexecuted. The
surrounding document's author owns the next step; inside `technical-writer` the
draft continues to that pipeline's technical review.
