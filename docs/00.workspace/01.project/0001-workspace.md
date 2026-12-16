---
title: "Workspace Purpose and Boundary Policy"
version: "2.1.0"
type: "governance/workspace-project"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
artifact_id: "WS-PRJ-0001"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# Workspace Purpose and Boundary Policy

## 문서 개요

### 목적과 독자

This repository builds, reviews, renews and delivers the public blog at
`https://buenhyden.github.io/`. It holds the site code, the site configuration,
the published posts and the delivery workflows, and it carries its own SDLC so
that redesign and feature work can continue in it.

For an interim period it also holds the business site at
`https://buenhyden.pages.dev/`, built from the same source with the `business`
site profile, until the business site moves to its own private repository. The
plan for that separation is SPEC-0001 in the
[Spec index](../../03.specs/README.md).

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

##### Workspace Lanes

The repository accepts two kinds of change. They are kept apart because they
have different authors, reviewers and checks.

| Lane                     | What changes                                                                                                                                 | Record and review                                                                                                      |
| :----------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- |
| Site change              | `src/`, `config/`, `api/`, `images/`, `root-files/`, `scripts/`, `tests/`, `docs/`, agent and CI files                                       | The [SDLC](../03.process/0001-sdlc.md): Requirement, Spec, Plan and Task as the change needs; reviewed and merged here |
| Publication pull request | `content/**`, its post assets, `config/content/**` and `src/generated/knowledge-disclosure.json`, opened from the private writing repository | Reviewed by the publication Roles and merged here; it is not an SDLC change and opens no Spec package                  |

Redesign is a site change: it follows the same SDLC, with `PRODUCT.md` and
`DESIGN.md` as the owners of the product purpose and the design system.

A change to the business site, including a business page under
`business-content/**`, is a site change under the SDLC. It is never a
publication pull request, and a publication pull request never touches the
business paths. The business site's product and design rules are recorded in
[DATA-0001](../../90.references/03.data/0001-business-site-product-design/README.md)
while it is here.

#### 지원 범위와 비대상

##### Working Rules

1. A publication pull request arrives from `blog-data`, the private repository
   where posts are written. It is the only connection between the two
   repositories. Nothing else is synchronized: there is no shared governance,
   no export record and no tracked path of that repository here.
2. A publication pull request changes only `content/**` with the post assets it names, and the content package that comes with the posts: `config/content/**` and `src/generated/knowledge-disclosure.json`. One that also changes site code, configuration or workflows is sent
   back to be split; the site part follows the SDLC.
3. `content/` holds published posts only. Drafts, private notes and source
   material never enter this repository, and a post's front matter decides its
   public state under the content contracts in `config/content/` and
   `config/contracts/`.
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

| Root                      | Owns                                                                                                                              |
| :------------------------ | :-------------------------------------------------------------------------------------------------------------------------------- |
| `src/`                    | The Next.js application: routes, components and rendering                                                                         |
| `config/`                 | Site TOML, the content package in `config/content/`, the document profiles and the interim business profile in `config/business/` |
| `api/`                    | The `blog-api` Worker                                                                                                             |
| `content/`                | Published posts only                                                                                                              |
| `business-content/`       | The business site's pages, for the interim; never published posts                                                                 |
| `images/`, `root-files/`  | Site images and files copied to the site root                                                                                     |
| `scripts/`                | Build, validation and agent runtime scripts                                                                                       |
| `tests/`                  | Unit, integration, end-to-end and Node tests                                                                                      |
| `docs/`                   | SDLC records and these work policies                                                                                              |
| `.agents/` and providers  | Agent entry, Roles, Skills and provider bindings                                                                                  |
| `PRODUCT.md`, `DESIGN.md` | Product purpose and public UI copy; colors, typography and components                                                             |
| `.github/workflows/`      | CI, Pages delivery and the interim business site deploy on GitHub-hosted runners                                                  |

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

Find the lane of the change in [Workspace Lanes](#workspace-lanes), read its
owner in [Authority](#authority) and follow the [Working Rules](#working-rules).

### 확인 기준

Run the checks the [Quality Policy](../04.quality/0002-quality.md) selects for
the changed roots and record the actual commands and results in the owning Task
or the pull request.

## 관계와 출처

### 관련 문서

- [Workspace glossary](0002-workspace-glossary.md)
- [SDLC](../03.process/0001-sdlc.md)
- [Approval Policy](../04.quality/0003-approval.md)
- [Quality Policy](../04.quality/0002-quality.md)
- [Scopes](../../../.agents/governance/scopes.md)
- [`PRODUCT.md`](../../../PRODUCT.md)
- [`DESIGN.md`](../../../DESIGN.md)

### 외부 근거

No external source beyond those linked in the sections above.
