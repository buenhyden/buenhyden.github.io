---
name: "static-export-verification"
description: "Verify the static export of the site before a release: build it, then check routes, internal links, both languages, the build identity and, when two builds are compared, that the exports are equal. Uses the repository's own build and verify commands and reports their exits. Does not deploy, change content or run the full quality gate."
metadata:
  title: "Static Export Verification"
  version: "0.1.0"
  type: "governance/skill"
  status: "draft"
  owner: "agent-evaluation-analyst"
  updated: "2026-12-15"
  artifact_id: "GOV-SKILL-STATIC-EXPORT-VERIFICATION"
---

# Static Export Verification

## Trigger

### When to Use

This shared skill contract owns the `static-export-verification` procedure. `.claude/skills/static-export-verification` is a symlink to this folder, so this file is the only body and no provider copy exists.

- **Agents**: Agents routed through Stage 00 skills; usually `qa-engineer` or `devops-engineer`.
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
- The full quality gate (`npm run quality:gate`) or `npm run test:smoke`: these are cost-guarded
  and need the operator's approval; this procedure selects the export checks one at a time.

## Procedure

### Steps

Inputs: the revision to release and a clean checkout with `npm ci` done. Node.js 26 or later.
The commands and the validators behind them are described in [scripts/README.md](../../../scripts/README.md)
and [scripts/validate/export/README.md](../../../scripts/validate/export/README.md).

1\. Build the export:

```bash
npm run build:ci
npm run build:manifest
```

`build:ci` builds the production profile into `out/` and checks the knowledge disclosure against
the posts. A failure stops the procedure.

2\. Build identity:

```bash
npm run verify:provenance
npm run verify:html-signature
```

The manifest names the source and builder; every HTML page carries the signature, source SHA and
language identifier.

3\. Routes and links:

```bash
npm run verify:route-map
npm run validate:taxonomy-slugs
npm run validate:internal-links -- --profile production
```

The route map matches the posts; taxonomy pages exist for every generated slug; every internal
link resolves and the export holds no private path. With `--profile production` the link check
also compares posts, routes, search, sitemap, language and image references with the published
set; without a profile that comparison is NOT_RUN and must be reported so.

4\. Both languages:

From the step 3 and step 2 results, confirm every post has its Korean and English page, each page
declares its language, and the alternate-language links point at each other. Report a post with one
language only as a finding.

5\. Export checks and smoke:

```bash
npm run verify:export
```

Thumbnail registry, image budget, internal links and the request smoke test over `out/`.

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
- [scripts/validate/export/README.md](../../../scripts/validate/export/README.md)
- [Quality policy](../../../docs/00.workspace/04.quality/0002-quality.md)

## Verification

### Checks

```bash
npm run test:build-check
```

This composes steps 1, 2 and 5 and must agree with their separate results. The equality check is
covered by its unit test in `tests/unit/scripts/compare-export-trees.unit.test.ts`.

Only when this Skill's own definition or resources change:

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
```

### Limits

A pass covers the local export of the checked revision. It does not prove the deployed site,
external link availability or browser behaviour beyond the request smoke test; the release browser
suite (`npm run test:browser:release`) and checks on the deployed address are separate evidence.
