---
title: "Repository Project Map"
version: "2.1.1"
type: "governance/knowledge"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
artifact_id: "GOV-KNOWLEDGE-PROJECT-MAP"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Repository Project Map

## 문서 개요

### 목적과 독자

This repository exists to build, renew, and deliver the standalone public blog
at `https://buenhyden.github.io/`. It holds the Next.js App Router site, the
published bilingual posts and their
taxonomy/schema contracts, optimized public images, prebuild/audit scripts, the
SDLC record, and the agent governance that works on all of it.

Published posts are not written here. They arrive only by a publication pull
request, which `publication-reviewer`, `content-package-auditor` and
`public-boundary-guard` review read-only and a person merges; the
[Approval Policy](../../docs/00.workspace/04.quality/0003-approval.md#publication-pull-requests)
owns that rule.

This map answers "where does this subject live and who owns it". It answers
nothing else: each row names the owner that holds the actual claim, and that
owner is what a reader checks.

### 책임과 적용 범위

The four areas below are the top-level division a reader needs before choosing a
scope. Exact write ownership is decided by
[`../governance/scopes.md`](../governance/scopes.md), not here.

| Area           | Roots                                                               | What it is                                                                                                                                                      |
| :------------- | :------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Site           | `src/`, `config/`, `public/`, `root-files/`                         | Next.js App Router application, typed JSON configs/schemas, optimized images and prebuild static feeds; `root-files/` holds the files served from the site root |
| Public content | `content/`                                                          | Published bilingual entries, topics, series, and profile pages                                                                                                  |
| Governance     | `.agents/`, `.claude/`, `.codex/`, `docs/`                          | Agent policies, Roles, Skills, provider bindings and the SDLC record                                                                                            |
| Automation     | `scripts/`, `tests/`, `.github/`, `.husky/`, `.agents/evaluations/` | Prebuild/audit/validation scripts, test suites, self-contained CI/Pages workflows, Git hooks, eval evidence                                                     |

`config/` holds site configuration (`config/site/`), taxonomy and DRP policy
(`config/taxonomy/`), JSON schemas (`config/schemas/`), and content templates
(`config/templates/`); [`../../config/README.md`](../../config/README.md)
describes them. `content/` has no README and no `AGENTS.md`, because the build
reads every Markdown file under it as published content.

`.workspace/` is a scratch root and belongs to no area. Nothing in it is
tracked; it holds no durable claim, and nothing is promoted from it directly.
`.workspace-memory/` holds the local session archive once the operator enables
capture; it is ignored by Git and absent by default.

## 내용 계약

### 입력과 전제

The owners linked below hold the facts; this page only points to them.

### 본문과 규칙

#### Maintenance

Commands are owned by `package.json`. The composed entry points are
`npm run prebuild` (`build:media`, `validate:config-contracts`,
`generate:seo-search`), `npm run build` (with its `postbuild` step, which sets the page
language on English pages), `npm run verify:export` (static export audit on `./out`),
`npm run test:e2e` (Playwright checks on `./out`), and `npm run quality:gate`
(`lint`, `typecheck`, `validate:public-copy`, `validate:content-structure`,
`test:unit`, `test:integration`, `test:contracts`, `test:workflows`, `build`,
`verify:export`, `test:e2e`).

When an owner in the table below moves, its row is rewritten or removed in the
same change. This file never becomes the place a claim lives.

##### Provenance of Navigation Entries

The following metadata applies separately to each subject row in `Canonical
Owners`: `source` is that row's canonical-owner path, not this map; `owner` is
that source's declared owner (routing maintenance here belongs to
`doc-governor`).

| Field           | Observation and reuse condition                                                                   |
| :-------------- | :------------------------------------------------------------------------------------------------ |
| source_revision | Standalone blog tree (2026-12-22); compare relevant source bytes before reuse                     |
| scope           | Each subject's owner routing only; source prose and live provider behavior are not certified here |
| observed_at     | 2026-12-22; owner paths verified against current tree                                             |
| review          | Navigation-only; semantic review belongs to each source owner                                     |
| invalidated_by  | Source/path/owner change, deletion or sensitivity change                                          |
| sensitivity     | Public repository routing; no secret or unpublished content retained                              |

Apply [fact invalidation](../governance/agent-operation.md#fact-provenance-and-invalidation)
to affected rows and downstream summaries.

#### Canonical Owners

| Subject                                                 | Canonical owner                                                                                              | Rechecked by                              |
| :------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------- | :---------------------------------------- |
| What this repository is, for a human                    | [`../../README.md`](../../README.md)                                                                         | Reading the root README                   |
| Product intent, routes, SEO/AEO and AdSense policy      | [`../../PRODUCT.md`](../../PRODUCT.md)                                                                       | Reading the product contract              |
| Visual design, typography, parallax and CLS authority   | [`../../DESIGN.md`](../../DESIGN.md)                                                                         | Frontend scope loading rule               |
| Site application code                                   | [`../../src/README.md`](../../src/README.md)                                                                 | `npm run typecheck`, `npm run test:unit`  |
| Site settings, taxonomy, schemas and content templates  | [`../../config/README.md`](../../config/README.md)                                                           | `npm run validate:config-contracts`       |
| Prebuild, audit, validation and agent scripts           | [`../../scripts/README.md`](../../scripts/README.md)                                                         | The `package.json` scripts that call them |
| Test suites (`contracts`, `unit`, `integration`, `e2e`) | [`../../tests/README.md`](../../tests/README.md)                                                             | `npm run test`, `npm run test:e2e`        |
| Publication pull request review                         | [`../../docs/00.workspace/04.quality/0003-approval.md`](../../docs/00.workspace/04.quality/0003-approval.md) | Reading the approval policy               |
| Durable, solution-independent outcomes                  | [`../../docs/01.requirements/README.md`](../../docs/01.requirements/README.md)                               | Stage 01 index parity                     |
| Current structure and durable decisions                 | [`../../docs/02.architecture/README.md`](../../docs/02.architecture/README.md)                               | Stage 02 index parity                     |
| Active change contracts and their evidence              | [`../../docs/03.specs/README.md`](../../docs/03.specs/README.md)                                             | Stage 03 index parity                     |
| Operator guides, policies, runbooks                     | [`../../docs/05.operations/README.md`](../../docs/05.operations/README.md)                                   | Stage 05 index parity                     |
| Non-authoritative research and audits                   | [`../../docs/90.references/README.md`](../../docs/90.references/README.md)                                   | Reading the reference index               |
| Document shape, profile, and identity                   | [`../../docs/99.templates/README.md`](../../docs/99.templates/README.md)                                     | `validate-document-profiles.mjs --check`  |
| Shared agent policy                                     | [`../governance/README.md`](../governance/README.md)                                                         | `validate-agent-imports.mjs`              |
| Role contracts and model bindings                       | [`../roles/README.md`](../roles/README.md)                                                                   | `validate-agent-imports.mjs`              |
| Reusable workflow procedures                            | [`../skills/README.md`](../skills/README.md)                                                                 | `validate-agent-imports.mjs`              |
| Reusable prompt contracts                               | [`../prompts/README.md`](../prompts/README.md)                                                               | `validate-document-profiles.mjs --check`  |
| Representative behavior evidence                        | [`../evaluations/README.md`](../evaluations/README.md)                                                       | Reading the eval index                    |

## 적용과 확인

### 적용 방법

Find the subject under [Canonical Owners](#canonical-owners), then read its owner.

### 확인 기준

Each row names how it is rechecked in its Rechecked by column.

## 관계와 출처

### 관련 문서

- [`README.md`](README.md)
- [`glossary.md`](glossary.md)
- [`../README.md`](../README.md)
- [`../governance/scopes.md`](../governance/scopes.md)
- [`0001-workspace.md`](../../docs/00.workspace/01.project/0001-workspace.md)

### 외부 근거

No external source applies.
