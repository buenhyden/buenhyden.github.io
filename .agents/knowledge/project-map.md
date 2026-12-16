---
title: "Repository Project Map"
version: "1.0.0"
type: "governance/knowledge"
status: "draft"
owner: "doc-governor"
updated: "2026-12-15"
artifact_id: "GOV-KNOWLEDGE-PROJECT-MAP"
---

# Repository Project Map

## Overview

This repository exists to build, renew (redesign) and deliver the web pages of
the public blog. It holds the Next.js site, the `blog-api` Worker, the published
posts and their content package, the site's settings and assets, the checks
around them, the SDLC record, and the agent governance that works on all of it.
Site redesign and feature work are ongoing, so the site code and its design
authority are the centre of the map.

Published posts are not written here. They arrive only by a publication pull
request, which publication-reviewer, content-package-auditor and
public-boundary-guard review read-only and a person merges; the
[Approval Policy](../../docs/00.workspace/04.quality/0003-approval.md#publication-pull-requests)
owns that rule.

This map answers "where does this subject live and who owns it". It answers
nothing else: each row names the owner that holds the actual claim, and that
owner is what a reader checks.

## Scope

The four areas below are the top-level division a reader needs before choosing a
scope. Every tracked top-level directory appears in exactly one row;
`.agents/evaluations/` is the one nested path listed apart from its parent.
Tracked root files (entry shims, `PRODUCT.md`, `DESIGN.md`, `CHANGELOG.md`,
package, formatter, linter, test and build configuration) are routed file by
file in the scope matrix. Exact write ownership is decided by
[`../governance/scopes.md`](../governance/scopes.md), not here.

| Area           | Roots                                                               | What it is                                                                                 |
| :------------- | :------------------------------------------------------------------ | :----------------------------------------------------------------------------------------- |
| Site           | `src/`, `api/`, `config/`, `images/`, `root-files/`                 | The Next.js application, the `blog-api` Worker, site settings, image sources, root files   |
| Public content | `content/`                                                          | Published posts, arriving only by a publication pull request                               |
| Governance     | `.agents/`, `.claude/`, `.codex/`, `docs/`                          | Agent policies, Roles, Skills, provider bindings and the SDLC record                       |
| Automation     | `scripts/`, `tests/`, `.github/`, `.husky/`, `.agents/evaluations/` | Build and validation scripts, test suites, CI and Pages delivery, Git hooks, eval evidence |

`config/` holds the site's TOML layers under `_default/`, `development/` and
`production/`, the content package under `config/content/`, and the post
profiles under `config/contracts/`; [`../../config/README.md`](../../config/README.md)
describes them. `content/` has no README and no `AGENTS.md`, because the build
reads every Markdown file under it as a published post.

`.workspace/` is a scratch root and belongs to no area. Nothing in it is
tracked; it holds no durable claim, and nothing is promoted from it directly.
`.workspace-memory/` holds the local session archive and is ignored by Git.

## Canonical Owners

| Subject                                        | Canonical owner                                                                                              | Rechecked by                              |
| :--------------------------------------------- | :----------------------------------------------------------------------------------------------------------- | :---------------------------------------- |
| What this repository is, for a human           | [`../../README.md`](../../README.md)                                                                         | Reading the root README                   |
| Product intent, readers and what pages must do | [`../../PRODUCT.md`](../../PRODUCT.md)                                                                       | Reading the product brief                 |
| Visual design authority for any redesign       | [`../../DESIGN.md`](../../DESIGN.md)                                                                         | Frontend scope loading rule               |
| Site application code                          | [`../../src/README.md`](../../src/README.md)                                                                 | `npm run typecheck`, `npm run test:unit`  |
| The `blog-api` Worker                          | [`../../api/README.md`](../../api/README.md)                                                                 | The Worker's own checks                   |
| Site settings, content package, post profiles  | [`../../config/README.md`](../../config/README.md)                                                           | `npm run validate:content-contracts`      |
| Build, export and content scripts              | [`../../scripts/README.md`](../../scripts/README.md)                                                         | The `package.json` scripts that call them |
| Test suites                                    | [`../../tests/README.md`](../../tests/README.md)                                                             | `npm run test`                            |
| Publication pull request review                | [`../../docs/00.workspace/04.quality/0003-approval.md`](../../docs/00.workspace/04.quality/0003-approval.md) | Reading the approval policy               |
| Durable, solution-independent outcomes         | [`../../docs/01.requirements/README.md`](../../docs/01.requirements/README.md)                               | Stage 01 index parity                     |
| Current structure and durable decisions        | [`../../docs/02.architecture/README.md`](../../docs/02.architecture/README.md)                               | Stage 02 index parity                     |
| Active change contracts and their evidence     | [`../../docs/03.specs/README.md`](../../docs/03.specs/README.md)                                             | Stage 03 index parity                     |
| Operator guides, policies, runbooks            | [`../../docs/05.operations/README.md`](../../docs/05.operations/README.md)                                   | Stage 05 index parity                     |
| Non-authoritative research and audits          | [`../../docs/90.references/README.md`](../../docs/90.references/README.md)                                   | Reading the reference index               |
| Document shape, profile, and identity          | [`../../docs/99.templates/README.md`](../../docs/99.templates/README.md)                                     | `validate-document-profiles.mjs --check`  |
| Shared agent policy                            | [`../governance/README.md`](../governance/README.md)                                                         | `validate-agent-imports.mjs`              |
| Role contracts and model bindings              | [`../roles/README.md`](../roles/README.md)                                                                   | `validate-agent-imports.mjs`              |
| Reusable workflow procedures                   | [`../skills/README.md`](../skills/README.md)                                                                 | `validate-agent-imports.mjs`              |
| Reusable prompt contracts                      | [`../prompts/README.md`](../prompts/README.md)                                                               | `validate-document-profiles.mjs --check`  |
| Representative behavior evidence               | [`../evaluations/README.md`](../evaluations/README.md)                                                       | Reading the eval index                    |

## Maintenance

Commands are owned by `package.json`. The composed entry points are
`npm run test:smoke` (the CI build, build manifest, provenance and HTML
signature verification, export check and browser suites) and
`npm run quality:gate`, which runs lint, format, typecheck, the unit,
integration, Node and workflow suites and then `test:smoke`. The two are not
equivalent: `quality:gate` is a superset, and both need the operator's approval
before a run under the
[Quality Policy](../../docs/00.workspace/04.quality/0002-quality.md).

Naming a command that does not exist, and claiming two commands are equivalent
when one is a superset, are the two ways this map goes stale. A command row is
resolved against `package.json` and expanded to its leaf scripts before it is
trusted.

When an owner in the table above moves, its row is rewritten or removed in the
same change. This file never becomes the place a claim lives.

### Provenance of Navigation Entries

The following metadata applies separately to each subject row in `Canonical
Owners`: `source` is that row's canonical-owner path, not this map; `owner` is
that source's declared owner (routing maintenance here belongs to
`doc-governor`). It covers navigation, not a semantic acceptance of every
source's contents. A directory owner is a routing boundary, not a verified fact.

| Field           | Observation and reuse condition                                                                                                                     |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| source_revision | Git commit `3bc50a7ff8` plus the uncommitted governance rewrite of 2026-12-15; compare the relevant source bytes with the current tree before reuse |
| scope           | Each subject's owner routing only; source prose and live provider behavior are not certified here                                                   |
| observed_at     | 2026-12-15; owner path and declared-owner recheck, not a fresh execution of every listed command                                                    |
| review          | Navigation-only; semantic review pending at the actual source owner before a claim is reused or promoted                                            |
| invalidated_by  | Source/path/owner change, deletion or sensitivity change                                                                                            |
| sensitivity     | Public repository routing; no secret or unpublished content retained                                                                                |

Apply [fact invalidation](../governance/agent-operation.md#fact-provenance-and-invalidation)
to affected rows and downstream summaries. A missing expiry value means no
expiry was observed, not unlimited freshness.

## Related Documents

- [`README.md`](README.md)
- [`glossary.md`](glossary.md)
- [`../README.md`](../README.md)
- [`../governance/scopes.md`](../governance/scopes.md)
- [`0001-workspace.md`](../../docs/00.workspace/01.project/0001-workspace.md)
