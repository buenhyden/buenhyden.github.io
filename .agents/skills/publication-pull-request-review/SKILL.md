---
name: "publication-pull-request-review"
description: "Read-only review of an incoming publication pull request: the pull request that brings published posts, their assets, the content package files under config/content and the knowledge disclosure. Checks allowed paths, both language copies, no draft, the public boundary and the disclosure and dictionary checks, then returns PASS or FAIL for the human merge. Does not merge, write posts or review code pull requests."
metadata:
  title: "Publication Pull Request Review"
  version: "1.7.0"
  type: "governance/skill"
  status: "active"
  owner: "agent-evaluation-analyst"
  updated: "2026-12-15"
  artifact_id: "GOV-SKILL-PUBLICATION-PULL-REQUEST-REVIEW"
---

# Publication Pull Request Review

## Trigger

### When to Use

This shared skill contract owns the `publication-pull-request-review` procedure. `.claude/skills/publication-pull-request-review` is a symlink to this folder, so this file is the only body and no provider copy exists.

- **Agents**: [publication-reviewer](../../roles/publication-reviewer.md).
- **Paths**: `.agents/skills/publication-pull-request-review/SKILL.md`
- **Tasks**: Use when a pull request is classified as a publication pull request and needs a
  verdict before a human merges it.

Trigger Tests:

Positive and negative cases live in
[`references/trigger-tests.md`](references/trigger-tests.md). Read them when
changing selection or the description.

### When Not to Use

- A code pull request (it changes `src/`, `scripts/`, `tests/` or configuration outside
  `config/content/`): use the code review procedure.
- Writing, editing or translating a post: posts are written in the source repository and arrive
  here only through a publication pull request.
- Merging: the merge is a human action. This procedure never edits the branch, never changes
  `draft` and never merges.

## Procedure

### Steps

Inputs: the pull request number or head revision, its changed-file list and the head checkout.
Record the head revision; a new push invalidates the review.

1\. Allowed paths:

List the changed files (`git diff --name-status <base>...<head>`). Every path must lie under
`content/` or `config/content/`, or be `src/generated/knowledge-disclosure.json`. Any other path is
a blocker: code changes belong in a separate code pull request.

2\. Both language copies:

For each added or changed post folder, the Korean copy (`index.md`, or `_index.md` for a
collection) and the English copy (`index.en.md` or `_index.en.md`) are both present at the head.
A deletion removes both copies. Every asset a copy references resolves at the head.

3\. No draft:

Read the frontmatter of every changed copy. `draft: true` is a blocker; published copies carry
`draft: false`.

4\. Public boundary:

Run the `public-boundary-check` procedure on the changed files.
Every private path, personal address, secret-like value or source-only term is a blocker. Report
the path, line and redacted evidence, never the value.

5\. Content contract and disclosure:

Run the checks below on the head checkout and record their exits. The content contract checks the
posts, the classification dictionary and the tag registry; the CI build checks that the disclosure
matches the posts, names no draft and that posts carry no private path
([public-content-boundary.mjs](../../../scripts/lib/content/public-content-boundary.mjs)). When CI
already ran them on the same head revision, quote the CI result instead of rerunning.

6\. Verdict:

PASS only when steps 1 to 5 all pass. Return the verdict in the shape the
[publication-reviewer](../../roles/publication-reviewer.md) Output Contract gives.

### Failure Handling

A blocker makes the verdict FAIL; the fix belongs to the source repository, which sends a new
revision of the pull request, and the review restarts on that revision. A required check that
cannot run (for example, the content contract without its operator-supplied inputs) also makes the
verdict FAIL, with the reason "check not run", not a claim that the content is wrong.

## Outputs

### Artifacts

`handoff:publication-review`: pull request, reviewed revision, verdict, blocking items with paths,
warnings, and a result for every check.

### Handoff

The human who owns the merge decides it. Related documents:

- [publication-reviewer](../../roles/publication-reviewer.md)
- `public-boundary-check`
- [Approval policy](../../../docs/00.workspace/04.quality/0003-approval.md)

## Verification

### Checks

```bash
git diff --name-status <base>...<head>
npm run validate:content-contracts
npm run build:ci
```

`validate:content-contracts` needs `CONTENT_PREVIOUS_DICTIONARY_REVISION` and
`CONTENT_EXPECTED_CLASSIFICATION_SHA256`; without them it exits with an input error, reported as
not run.

Only when this Skill's own definition or resources change:

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
```

### Limits

A PASS means the pull request is ready for a human merge decision on the reviewed revision. It does
not prove the claims in the posts, a later revision, or a deployment; `npm run verify:export` and
the release checks of `static-export-verification` cover
the built site.
