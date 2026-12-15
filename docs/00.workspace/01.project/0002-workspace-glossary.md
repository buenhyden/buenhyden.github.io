---
title: "Blog Workspace Glossary"
version: "1.1.0"
type: "governance/workspace-glossary"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
artifact_id: "WS-PRJ-0002"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# Blog Workspace Glossary

## 문서 개요

### 목적과 독자

This page is the workspace-domain part of the Repository Vocabulary. It defines
the terms specific to building, reviewing and delivering the public blog and
routes their rules to the owner. These meanings grant no approval.

It is written for maintainers and agents who change the site, review a
publication pull request or prepare a release.

### 책임과 적용 범위

This page covers site, content, publication and branch terms. Provider-common
execution and policy terms, such as Task, evidence, approval and acceptance,
belong to the [shared glossary](../../../.agents/knowledge/glossary.md) and
keep their common meaning here.

## 내용 계약

### 입력과 전제

- The Repository Vocabulary has two pages: the
  [shared glossary](../../../.agents/knowledge/glossary.md) owns
  provider-common terms, and this page owns the domain terms below.
- Operating rules and approval boundaries live in each term's linked owner,
  never in this glossary.

### 본문과 규칙

#### 용어 정의 규칙

Each row gives the term, its scope, its definition and its owner; the Meaning
cell also carries the Korean form as `한국어:` and the term it is confused with
as `Not:`. Neither page copies the other's definitions.

#### 로컬 용어 표

| Term                     | Scope               | Meaning                                                                                                                                                                                                                                                                                                                                                                                                 | Owner                                                                  |
| :----------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------- |
| site                     | Blog / delivery     | The Next.js application in `src/`, its configuration in `config/`, its assets and the static export that Pages serves. 한국어: 사이트. Not: `content`, the published posts.                                                                                                                                                                                                                             | [`PRODUCT.md`](../../../PRODUCT.md), [`DESIGN.md`](../../../DESIGN.md) |
| content                  | Blog / publication  | The published posts under `content/`. Only posts that passed a publication pull request live here; drafts never do. 한국어: 공개 콘텐츠. Not: the site that renders them.                                                                                                                                                                                                                               | [Workspace policy](0001-workspace.md)                                  |
| publication pull request | Blog / publication  | A pull request from `blog-data`, the private writing repository, that adds or updates posts under `content/` with their assets and brings the content package they need. It is reviewed and merged here and is not an SDLC change. 한국어: 발행 PR. Not: a site change.                                                                                                                                 | [Approval Policy](../04.quality/0003-approval.md)                      |
| content package          | Blog / publication  | The files that arrive with posts in a publication pull request: `config/content/` (public classification dictionary, rendering profile, tag registry) and `src/generated/knowledge-disclosure.json`. The post profiles in `config/contracts/` belong to this repository. 한국어: 콘텐츠 패키지. Not: a post itself.                                                                                     | [Quality Policy](../04.quality/0002-quality.md)                        |
| public boundary          | Blog / security     | The line between what may appear in the built site and what may not: drafts, private references, secrets and unpublished paths. 한국어: 공개 경계. Not: the GitHub repository visibility.                                                                                                                                                                                                               | [Quality Policy](../04.quality/0002-quality.md)                        |
| site change              | Blog / development  | Any change to the site, its tests, scripts, configuration, workflows or governance. It follows the SDLC, including redesign. 한국어: 사이트 변경. Not: a publication pull request.                                                                                                                                                                                                                      | [SDLC](../03.process/0001-sdlc.md)                                     |
| business site            | Business / delivery | The author's business site at `https://buenhyden.pages.dev/`, built from this repository's source with the `business` site profile from `business-content/` and `config/business/` and deployed to the Cloudflare Pages project `buenhyden`. It lives here only for an interim period, until it moves to its own private repository. 한국어: 사업 사이트. Not: the blog, or a publication pull request. | [Workspace policy](0001-workspace.md)                                  |
| main                     | Blog / Git          | The protected default branch. Its state is what Pages deploys and what Release Please versions. 한국어: 기본 브랜치. Not: a deployment record.                                                                                                                                                                                                                                                          | [Git policy](../03.process/0004-git.md)                                |
| publication branch       | Blog / Git          | The head branch of a publication pull request, named `publication/<slug>`. 한국어: 발행 브랜치. Not: a feature branch.                                                                                                                                                                                                                                                                                  | [Git policy](../03.process/0004-git.md)                                |

#### 공통 용어집과의 경계

Keep one meaning owner per term. Update a term together with its consumers
when its source changes. A provider-common term moves to the shared glossary
instead of gaining a second definition here.

## 적용과 확인

### 적용 방법

1. Check the [shared glossary](../../../.agents/knowledge/glossary.md) first;
   add a term here only when its meaning is specific to this blog.
2. When a term shares a name with a common term, state its scope and link to
   the shared definition without copying it.
3. Update the linked owner and its consumers in the same change.

### 확인 기준

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

## 관계와 출처

### 관련 문서

- `requires`: [Shared glossary](../../../.agents/knowledge/glossary.md) — provider-common execution and policy vocabulary.
- `requires`: [Workspace policy](0001-workspace.md) — repository purpose and root boundaries.
- `related`: [Workspace architecture](../02.architecture/README.md) — workspace architecture descriptions and decisions.

### 외부 근거

No external standard governs this glossary; it follows the repository's shared
vocabulary contract.
