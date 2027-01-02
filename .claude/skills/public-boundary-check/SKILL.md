---
name: "public-boundary-check"
description: "Read-only check that a change is safe to make public: refuses drafts, private paths, personal addresses, secret-like values and terms that belong only to the source repository, in posts, code, configuration and documents. Runs the repository's boundary checks plus a search of the changed files and reports findings with redacted evidence. Does not fix, merge or release."
metadata:
  title: "Public Boundary Check"
  version: "0.2.0"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-02"
  artifact_id: "GOV-SKILL-PUBLIC-BOUNDARY-CHECK"
---

# Public Boundary Check

## Trigger

### When to Use

This shared skill contract owns the `public-boundary-check` procedure. `.claude/skills/public-boundary-check` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: [public-boundary-guard](../../../.agents/roles/public-boundary-guard.md),
  [publication-reviewer](../../../.agents/roles/publication-reviewer.md) for its boundary step, and
  [security-analyst](../../../.agents/roles/security-analyst.md) when reviewing public static data
  files (`search-index.{ko,en}.json`, RSS, sitemap) in `fullstack-website`.
- **Paths**: `.agents/skills/public-boundary-check/SKILL.md`
- **Tasks**: Use before a pull request is merged or a release is cut, when the change must be
  judged safe to publish.

Trigger Tests:

Positive and negative cases live in
[`references/trigger-tests.md`](references/trigger-tests.md). Read them when
changing selection or the description.

### When Not to Use

- A general security review of code paths (input validation, injection, dependencies): use the
  security analyst's procedures.
- Fixing a finding: the change owner fixes it; a post is fixed in the source repository and comes
  back through a new publication pull request.

## Procedure

### Steps

Inputs: the base and head revisions of the change and a checkout of the head.

1\. List the changed files:

```bash
git diff --name-only <base>...<head>
```

Every changed file is either reviewed below or reported under Not Checked.

2\. Run the executable boundary checks and record their exits:

- `npm run validate:boundary` — repository boundary validator (`validate-repository-boundary.mjs`, indexed in [scripts/README.md](../../../scripts/README.md))
  (forbids tracked paths of the business and source repositories, and source-only terms in governance
  text; it does not read posts, code or configuration, and it does not look for local absolute paths).
- `npm run validate:config-contracts` — refuses any file under `content/` that does not say `draft: false`.
- After a build, `npm run verify:export` — verifies zero broken links, zero raw `mailto:` on About, zero cross-locale leakage, and zero business/dev artifacts in `out/`.

3\. Search the changed files for what the checks do not cover:

```bash
git diff -U0 <base>...<head> | grep -nE '^\+.*draft:[[:space:]]*true'
git diff -U0 <base>...<head> | grep -nE '^\+.*[0-9]{2}_[A-Z][A-Za-z]+[/\\]'
git diff -U0 <base>...<head> | grep -nE '^\+.*([A-Za-z]:[/\\][Uu]sers|/home/|/Users/)'
git diff -U0 <base>...<head> | grep -nE '^\+.*[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'
git diff -U0 <base>...<head> | grep -nE '^\+.*(ghp_|github_pat_|gho_|sk-[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16}|xox[abp]-|-----BEGIN [A-Z ]*PRIVATE KEY)'
git diff -U0 <base>...<head> | grep -niE '^\+.*(api[_-]?key|secret|password|token)[[:space:]]*[:=][[:space:]]*[^[:space:]]{8,}'
```

Then search the added lines for the source repository's name and local path, and for the names of
its note-taking tool, its intake pipeline and its draft queue. These names are not written in this
file so that the file itself passes the check; take them from the operator or the publication pull
request's head repository.

4\. Check public static data artifacts and serialization boundaries (`next.config.ts` selects
`output: "export"`, so this repository has no API server or per-user auth layer):

- Review [generate-static-seo-and-search.mjs](../../../scripts/content/generate-static-seo-and-search.mjs),
  `src/lib/content-loader.ts` (`rehype-sanitize` protocol allowlist), and
  `src/lib/safe-json-ld.ts` (`<` escaping) whenever a change touches public static artifacts
  (`public/search-index.{ko,en}.json`, `rss.{ko,en}.xml`, `feed.xml`, `sitemap.xml`).
- Treat search indexes and feeds as unauthenticated public static artifacts: client-side
  filtering or hidden UI is never authorization. Verify the public-data allowlist, strict
  `ko`/`en` locale partitioning, anti-harvesting email assembly on About, and exclusion of
  every `draft: true` entry before serialization.

5\. Judge each hit:

- `draft: true` in a post: refuse.
- A private root, `.workspace/`, local absolute path or `file:` locator: refuse.
- An e-mail address, phone number or street address: refuse unless it is the site's published
  contact detail or a documentation example such as `example.com`.
- A secret-like value: refuse, even in a test fixture, unless it is an obvious placeholder.
- A source-only term: refuse in posts, code, configuration and current documents. Naming the source
  repository as the origin of publication pull requests is allowed, and a historical
  record that only mentions the separation may keep it, which the report states.
- A change that sets `NEXT_PUBLIC_ADSENSE_CLIENT_ID`, adds an ad or analytics script, or adds a
  browser-storage key: refuse unless the conditions of POL-0001-R07 and R08 in the
  [operations policies](../../../docs/05.operations/02.policies/README.md)
  are met and recorded, because the published notice says what the site stores and loads.
- A public static data artifact (`search-index.{ko,en}.json`, RSS, sitemap) that exposes private
  fields, unpublished drafts, unescaped `<` in JSON-LD, unsafe Markdown URL schemes, or
  cross-locale documents: refuse.

6\. Report each refusal with its rule, path, line and redacted evidence, and the verdict.

### Failure Handling

A refusal makes the verdict FAIL and goes back to the change owner. A check that cannot run, or a
changed file that cannot be read, makes the verdict FAIL with the reason. Never print a secret-like
value or personal address in full: give the first and last characters at most.

## Outputs

### Artifacts

`handoff:public-boundary`: reviewed revision, verdict, findings (rule, path:line, redacted
evidence), and files or checks not reviewed.

### Handoff

The change owner fixes the findings; the reviewer reruns this check on the new revision.

- [public-boundary-guard](../../../.agents/roles/public-boundary-guard.md)
- `publication-pull-request-review`
- `fullstack-website` — loads this check alongside `vulnerability-patterns` in its static data design and security review lanes

## Verification

### Checks

```bash
npm run validate:config-contracts
npm run validate:boundary
npm run verify:export
```

A planted `draft: true`, a private root path and a fake token in a scratch branch must each be
refused; the same branch without them must pass.

Only when this Skill's own definition or resources change:

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
```

### Limits

The search covers added lines of the reviewed revision only. It finds patterns, not every secret:
an encoded or split value can pass. PASS does not prove the history is clean or that a value was
never exposed elsewhere; a leaked secret must be revoked by its owner, not only removed.
