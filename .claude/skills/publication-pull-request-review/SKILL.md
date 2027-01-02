---
name: "publication-pull-request-review"
description: "Read-only review of an incoming publication pull request: the pull request that brings published posts, their assets and the content package files under config/taxonomy. Checks allowed paths, both language copies, no draft, the public boundary and the content contract, then returns PASS or FAIL for the human merge. Does not merge, write posts or review code pull requests."
metadata:
  title: "Publication Pull Request Review"
  version: "1.8.2"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-PUBLICATION-PULL-REQUEST-REVIEW"
---

# Publication Pull Request Review

## Trigger

### When to Use

This shared skill contract owns the `publication-pull-request-review` procedure. `.claude/skills/publication-pull-request-review` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: [publication-reviewer](../../../.agents/roles/publication-reviewer.md).
- **Paths**: `.agents/skills/publication-pull-request-review/SKILL.md`
- **Tasks**: Use when a pull request is classified as a publication pull request and needs a
  verdict before a human merges it.

Trigger Tests:

Positive and negative cases live in
[`references/trigger-tests.md`](references/trigger-tests.md). Read them when
changing selection or the description.

### When Not to Use

- A code pull request (it changes `src/`, `scripts/`, `tests/` or configuration outside
  `config/taxonomy/`): use the code review procedure.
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
`content/`, `public/images/content/`, or `config/taxonomy/`. Any other path is
a blocker: code changes belong in a separate code pull request.

2\. Both language copies:

For each added or changed post folder, the Korean copy (`index.md`, or `_index.md` for a
collection) and the English copy (`index.en.md` or `_index.en.md`) are both present at the head.
A deletion removes both copies. Every asset a copy references resolves at the head.

A `cover` is the same in both copies, and its files are in the pull request. Open the picture:
words in it are a blocker, because one picture serves both languages. The pull request names its
origin, as the root `DESIGN.md` asks. Warn when its subject is lost in the card, by day
or by night, or in the wide crop of a shared link.

3\. No draft:

Read the frontmatter of every changed copy. `draft: true` is a blocker; published copies carry
`draft: false`.

4\. Public boundary:

Run the `public-boundary-check` procedure on the changed files.
Every private path, personal address, secret-like value or source-only term is a blocker. Report
the path, line and redacted evidence, never the value.

5\. Content contract:

Run the checks below on the head checkout and record their exits. `validate:config-contracts` checks
posts and taxonomy against `config/schemas/*.schema.json`, the content folders and that no post is a draft;
`npm run test:contracts` checks tags, series and both language copies;
`npm run validate:boundary` (indexed in [scripts/README.md](../../../scripts/README.md))
verifies no tracked path from the source or business repository. When CI
already ran them on the same head revision, quote the CI result instead of rerunning.

6\. Verdict:

PASS only when steps 1 to 5 all pass. Return the verdict in the shape the
[publication-reviewer](../../../.agents/roles/publication-reviewer.md) Output Contract gives.

### Failure Handling

A blocker makes the verdict FAIL; the fix belongs to the source repository, which sends a new
revision of the pull request, and the review restarts on that revision. A required check that
cannot run (for example, because dependencies are not installed) also makes the
verdict FAIL, with the reason "check not run", not a claim that the content is wrong.

## Outputs

### Artifacts

`handoff:publication-review`: pull request, reviewed revision, verdict, blocking items with paths,
warnings, and a result for every check.

### Handoff

The human who owns the merge decides it. Related documents:

- [publication-reviewer](../../../.agents/roles/publication-reviewer.md)
- `public-boundary-check`
- [Approval policy](../../../docs/00.workspace/04.quality/0003-approval.md)

## Verification

### Checks

```bash
git diff --name-status <base>...<head>
npm run validate:config-contracts
npm run validate:boundary
npm run test:contracts
npm run build
```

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
