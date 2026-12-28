---
name: "static-export-verification"
description: "Verify the static export of the site before a release: build it, then check routes, internal links, both languages and, when two builds are compared, that the exports are equal. Uses the repository's own build and verify commands and reports their exits. Records the source revision; the deploy workflow checks the build identity. Does not deploy, change content or run the full quality gate."
metadata:
  title: "Static Export Verification"
  version: "0.1.8"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2026-12-28"
  artifact_id: "GOV-SKILL-STATIC-EXPORT-VERIFICATION"
---

# Static Export Verification

## Trigger

### When to Use

This shared skill contract owns the `static-export-verification` procedure. `.claude/skills/static-export-verification` is a symlink to this folder, so this file is the only body and no provider copy exists.

- **Agents**: Agents routed to this Skill; usually `qa-engineer` or `devops-engineer`.
- **Paths**: `.agents/skills/static-export-verification/SKILL.md`
- **Tasks**: Use when a release, or a merged publication pull request, needs evidence that the
  built site is complete and correct.

Trigger Tests:

Positive and negative cases live in
[`references/trigger-tests.md`](references/trigger-tests.md). Read them when
changing selection or the description.

### When Not to Use

- Reviewing an incoming publication pull request: use
  `publication-pull-request-review`.
- Deploying: this procedure produces evidence, not a deployment. A local pass is not proof of the
  deployed site.
- The full quality gate (`npm run quality:gate`) or `npm run test:e2e`: these are cost-guarded
  and need the operator's approval; this procedure selects the export checks one at a time.

## Procedure

### Steps

Inputs: the revision to release and a clean checkout with `npm ci` done. Node.js at the version in `.nvmrc`.
The commands and the validators behind them are described in [scripts/README.md](../../../scripts/README.md)
and [verify-static-export.mjs](../../../scripts/audit/verify-static-export.mjs).

1\. Build the export:

```bash
npm run build
```

`npm run build` runs `prebuild`, writes the export to `out/`, then `postbuild`
(the [language step](../../../scripts/README.md)) sets `lang="en"` on the English pages, so do not call
`next build` directly. `build:ci` runs that language step itself but skips
`prebuild`, so it can export stale search, feed and sitemap files. A failure stops the procedure.

2\. Build identity:

No local command checks the build manifest or the HTML signature; the deploy workflow does. Report build identity as NOT_RUN and
record the source SHA you built from.

3\. Routes and links:

```bash
npm run verify:export
```

This checks the required root files and hub routes, internal links, images, JSON-LD, search and RSS
language separation, `<html lang>` per locale folder, and forbidden artifacts. It does not compare every post with the export, so
check that each published post has its page in `out/`.

4\. Both languages:

From the files in `out/`, confirm every post has its Korean and English page and the
alternate-language links point at each other. Report a post with one
language only as a finding.

5\. Browser smoke: `npm run test:e2e` is cost-guarded. Report it as NOT_RUN unless it was approved
and run.

6\. Export equality (when two builds must match, such as a rebuild of the same revision or a
build in CI against a local build):

```bash
node scripts/validate/export/compare-export-trees.mjs <first-out> <second-out>
```

Exit 0: same file set outside `_next/`, identical bytes for files that cannot carry a chunk id,
and the same public identity on every HTML page. Exit 1 lists the differences; exit 2 is a usage
error.

7\. Report the revision, each command with its exit, and the findings.

### Failure Handling

A failing command stops the release; record its exit and output and hand the fix to its owner (a
content fix to the source repository as a new publication pull request, a site fix to its
implementer). A command that cannot run is reported as not run, never as passed.

## Outputs

### Artifacts

`handoff:export-verification`: revision, commands with exits, NOT_RUN items, and findings with the
route or file they concern.

### Handoff

The release owner decides the release from this evidence.

- [scripts/README.md](../../../scripts/README.md)
- [verify-static-export.mjs](../../../scripts/audit/verify-static-export.mjs)
- [Quality policy](../../../docs/00.workspace/04.quality/0002-quality.md)

## Verification

### Checks

```bash
npm run build
npm run verify:export
```

The export tree equality check is covered by `tests/integration/scripts-cli.integration.test.ts`.

Only when this Skill's own definition or resources change:

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
```

### Limits

A pass covers the local export of the checked revision. It does not prove the deployed site,
external link availability or browser behaviour; the release browser
suite (`npm run test:e2e`) and checks on the deployed address are separate evidence.
