---
title: "Workspace Purpose and Boundary Policy"
version: "3.4.0"
type: "governance/workspace-project"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
artifact_id: "WS-PRJ-0001"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# Workspace Purpose and Boundary Policy

## 문서 개요

### 목적과 독자

This repository builds, reviews, renews and delivers the standalone public blog
at `https://buenhyden.github.io/`. It holds the Next.js site code, build-time configuration schemas and taxonomy, published
bilingual Markdown posts, and delivery workflows, and it carries its own SDLC
so that redesign and feature work can continue in it. The separate business
site and engagement API now live in `hy-business.web` and are excluded from
this repository.

The policy is written for maintainers and agents who change the site, review a
publication pull request or prepare a release.

### 책임과 적용 범위

It covers the purpose of the repository, its working roots, the two kinds of
change it accepts and the owner of each root. Each linked owner keeps its own
rules; this policy does not restate them.

## 내용 계약

### 입력과 전제

The inputs are the current request, the changed files, the root `package.json`
commands and the owners linked below.

### 본문과 규칙

#### 프로젝트 정체성과 목적

The repository accepts two kinds of change. They are kept apart because they
have different authors, reviewers and checks.

| Lane                     | What changes                                                                                                                                                                        | Record and review                                                                                                      |
| :----------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- |
| Site change              | `src/`, `config/{site,schemas,templates}/`, `public/` (except `public/images/content/`), `scripts/`, `tests/`, `docs/`, agent and CI files                                          | The [SDLC](../03.process/0001-sdlc.md): Requirement, Spec, Plan and Task as the change needs; reviewed and merged here |
| Publication pull request | `content/**`, post assets under `public/images/content/`, and `config/taxonomy/**`, opened from the private writing repository, or here for a page with no source there or a revert | Reviewed by the publication Roles and merged here; it is not an SDLC change and opens no Spec package                  |

Redesign is a site change: it follows the same SDLC, with `PRODUCT.md` and
`DESIGN.md` as the owners of the product purpose and the design system.
Business-site assets (`business-content/`, `config/business/`, `api/`) belong
exclusively to `hy-business.web` and are blocked by the public boundary check.

#### 지원 범위와 비대상

##### Working Rules

1. A publication pull request arrives from `blog-data`, the private repository
   where posts are written. It is the only connection between the two
   repositories. Nothing else is synchronized: there is no shared governance,
   no export record and no tracked path of that repository here.
   A page under `content/pages/` with no source there is edited here, and a published post is reverted here, through the same kind of pull request, as the [Approval Policy](../04.quality/0003-approval.md#publication-pull-requests) sets.
2. A publication pull request changes only `content/**` with the post assets it names under `public/images/content/` and `config/taxonomy/**`. One that also changes site code, configuration or workflows is sent
   back to be split; the site part follows the SDLC.
3. `content/` holds published posts and profile pages only (`entries/`, `topics/`, `series/`, `pages/`). Drafts, private notes and source
   material never enter this repository, and every document's front matter must
   pass `config/schemas/*.schema.json` and `config/taxonomy/*.json`.
4. The public boundary is checked on every change that can reach the built
   site: the content contracts, the draft guard and the export checks named by
   the [Quality Policy](../04.quality/0002-quality.md).
5. Do not deploy, publish, merge, create a release or change a token without
   the approval the [Approval Policy](../04.quality/0003-approval.md) names.
6. `.workspace/` is an ignored scratch surface for local diagnostics and
   previews. Nothing in it is tracked, it grants no authority, and a file there
   is never Task evidence. Secrets and personal data are not stored there.
7. Report only paths and credential-like key names when inspecting
   configuration; never reveal stored values.

#### 디렉터리 및 책임 경계

##### Authority

| Root                      | Owns                                                                                                                                                 |
| :------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/`                    | The Next.js App Router application: routes, components, loader, SEO, rendering, and `src/app/design-system.txt`                                      |
| `config/`                 | Typed site JSON (`config/site/`), taxonomy & DRP (`config/taxonomy/`), JSON schemas (`config/schemas/`), and content templates (`config/templates/`) |
| `content/`                | Published bilingual entries, topics, series, and profile pages only                                                                                  |
| `public/`                 | Public static assets: `images/` (`parallax`, `thumbnails`, `content`, `external`, `og`), `root-files/`, and generated search/RSS/sitemap artifacts   |
| `scripts/`                | Prebuild media/SEO/search generators, export audit, validation, and agent runtime scripts                                                            |
| `tests/`                  | Contract (`tests/contracts`), unit (`tests/unit`), integration (`tests/integration`), and Playwright static-export E2E (`tests/e2e`) tests           |
| `docs/`                   | SDLC records and these work policies                                                                                                                 |
| `.agents/` and providers  | Agent entry, Roles, Skills and provider bindings                                                                                                     |
| `PRODUCT.md`, `DESIGN.md` | Product purpose, route/SEO/AdSense contracts; visual, typography, parallax, and CLS design contract                                                  |
| `.github/workflows/`      | Self-contained CI, Pages delivery (`pages-build-deploy.yml`), and Release Please on GitHub-hosted runners                                            |

The working roots with their own `AGENTS.md` are `src`, `scripts`, `tests` and
`docs` with its stages; `content` has none, and its Roles are named in
[scopes](../../../.agents/governance/scopes.md).

##### Readiness and Handoff

A site change is ready when its Spec criteria have linked evidence and the
checks the Quality Policy selects have passed. A publication pull request is
ready when the publication Roles report no blocking finding and the public
boundary checks pass. Hand off between site, content and delivery owners
instead of letting one Role cross all of them.

## 적용과 확인

### 적용 방법

Find the lane of the change in [프로젝트 정체성과 목적](#프로젝트-정체성과-목적), read its
owner in [Authority](#authority) and follow the
[Working Rules](#working-rules).

### 확인 기준

Run the checks the [Quality Policy](../04.quality/0002-quality.md) selects for
the changed roots and record the actual commands and results in the owning Task
or the pull request.

## 관계와 출처

### 관련 문서

- `requires`: [Workspace glossary](0002-workspace-glossary.md) — domain-specific vocabulary for this repository.
- `requires`: [SDLC](../03.process/0001-sdlc.md) — site-change phases, records, and promotion targets.
- `requires`: [Approval Policy](../04.quality/0003-approval.md) — approval classes and publication PR merge rules.
- `requires`: [Quality Policy](../04.quality/0002-quality.md) — public-boundary checks and CI gate placement.
- `requires`: [Scopes](../../../.agents/governance/scopes.md) — write ownership and publication Roles for `content/`.
- `related`: [Workspace Control Plane](../02.architecture/01.descriptions/0001-workspace-control-plane.md) — structural topology of the six layers and intake lanes.
- `related`: [buenhyden.github.io Web Application Architecture](../02.architecture/01.descriptions/0005-buenhyden-web-application.md) — persistent frontend, routing, and design-system architecture.
- `related`: [buenhyden.github.io Content and Export Pipeline](../02.architecture/01.descriptions/0006-buenhyden-content-and-export-pipeline.md) — persistent build-time content, media, SEO, and static export pipeline.
- `related`: [`PRODUCT.md`](../../../PRODUCT.md) — durable product purpose, routes, and SEO/AdSense contracts.
- `related`: [`DESIGN.md`](../../../DESIGN.md) — durable visual, typography, parallax, and design-system contract.

### 외부 근거

No external source beyond those linked in the sections above.
