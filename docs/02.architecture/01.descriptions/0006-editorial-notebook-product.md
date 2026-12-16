---
title: "Editorial Notebook Product Architecture"
version: "1.8.0"
type: "sdlc/product-architecture-description"
status: "active"
owner: "architect"
updated: "2026-12-16"
artifact_id: "PROD-AD-0006"
adoption: "active in the source repository as AD-0006 (1.7.3); moved here as PROD-AD-0006 under SPEC-0002 (operator 2026-12-16: 'approve options (1) to (3)')"
layer: "architecture"
scope:
  subject: "site"
  layer: "product"
---

# Editorial Notebook Product Architecture

## 문서 개요

### 목적과 독자

This description covers the public web product that
[REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) requires: a
statically exported Next.js site built from authored Markdown, with three
reading route families, a single search surface and an editorial home. It is
written for maintainers and reviewers who change the site, its content contract
or its delivery.

Each statement below is either observed in this repository, with the path that
shows it, or intended, meaning only a document states it. The site's visual
identity is decided in
[PROD-ADR-0081](../02.decisions/0081-current-site-identity-and-rendering.md), and the
workspace around the site is described in AD-0001 in the private source
repository.

### 책임과 적용 범위

| arc42 concern            | Answered in                                                                                                                                |
| :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| Goals and requirements   | [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) and the Requirement Mapping under 확인 기준                                |
| Constraints              | 입력과 전제 below; [PROD-ADR-0081](../02.decisions/0081-current-site-identity-and-rendering.md)                                            |
| Context and scope        | 설계 대상과 제품 경계 below                                                                                                                |
| Solution strategy        | 설계 대상과 제품 경계 below                                                                                                                |
| Building blocks          | 컴포넌트 및 데이터 흐름 below                                                                                                              |
| Runtime                  | 배포·운영 토폴로지 below; the exported site has no server runtime                                                                          |
| Deployment               | 배포·운영 토폴로지 below                                                                                                                   |
| Crosscutting concepts    | Quality scenarios under 확인 기준                                                                                                          |
| Architecture decisions   | [Decisions index](../02.decisions/README.md)                                                                                               |
| Quality requirements     | Quality scenarios under 확인 기준; REQ-0006 NFR rows                                                                                       |
| Risks and technical debt | Risks under 확인 기준                                                                                                                      |
| Glossary                 | Left out: route and content terms are defined in [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) and the content contracts |

## 내용 계약

### 입력과 전제

- REQ-0006 sets three reading route families, one search surface and Korean or
  English reading in either theme.
- [PROD-ADR-0081](../02.decisions/0081-current-site-identity-and-rendering.md) fixes the visual identity.
- Public deployment, content publication and `draft: false` transitions need
  explicit approval.
- The site has no required runtime server and no hosted backend, as the product
  boundary below states; the optional engagement API adds features only and its
  absence or failure leaves every page readable.

### 본문과 규칙

#### 설계 대상과 제품 경계

- The site is a static export with no runtime server: `output: "export"` and
  `trailingSlash` in `next.config.ts`.
- Search runs in the browser over a generated index; no hosted search backend
  exists (`src/lib/search/search-engine.ts`,
  `scripts/build/generate-search-index.mjs`).
- This repository builds and deploys the production artifact from its own
  `main` (`.github/workflows/pages-build-deploy.yml`); `npm run test:build-check`
  runs the same build checks locally.
- Notes from the private writing workspace reach the site only as approved
  drafts under `content/`; that hand-off belongs to AD-0007 in the private
  source repository.
- An optional engagement API for page views, likes and the contact form is
  decided in
  [PROD-ADR-0102](../02.decisions/0102-optional-engagement-api-on-cloudflare.md)
  and SPEC-0178: a Cloudflare Worker with D1 under `api/`, called from
  the browser only when `[engagement] apiBase` in
  `config/_default/params.toml` is set. It was first deployed on 2026-12-15
  ([RUN-0023](../../05.operations/03.runbooks/0023-blog-api-operations.md)), and the
  static export neither builds against nor waits for it.

Readers reach the site at the base URL in `config/_default/config.toml`.
The author writes Markdown under `content/` and approves publication. The
public repository `buenhyden/buenhyden.github.io` holds the site and its
published posts and serves them on GitHub Pages
(`.github/workflows/pages-build-deploy.yml`); new posts arrive as publication
pull requests from the private source repository. Comments use
GitHub Discussions through Giscus (`src/components/GiscusComments.tsx`).
Analytics and advertising are configured for production in
`config/production/params.toml` and loaded by
`src/components/analytics/AnalyticsRuntime.tsx`.

Context view. Scope: the web product and its neighbors. Audience: maintainers.
Legend: a person is a rounded node, a system is a box, an external system is a
box with a dashed border; an arrow names what flows.

```mermaid
flowchart LR
  reader([Reader])
  author([Author])
  source[Private source repository]
  pages[Public Pages repository<br/>buenhyden.github.io]
  giscus[GitHub Discussions via Giscus]
  analytics[Google Analytics and AdSense]
  author -- writes content and approves --> source
  source -- publication pull requests --> pages
  pages -- serves static site --> reader
  reader -- posts comments --> giscus
  reader -- page views --> analytics
  classDef external stroke-dasharray: 4 4
  class pages,giscus,analytics external
```

Trade-offs:

- **Clean break versus kept addresses**: entries use their current source slug
  and areas their registered slug, so retired page and asset paths, including
  the former `/posts/<segment>/…` addresses, return an ordinary 404 instead of
  redirects, aliases or crosswalks
  ([PROD-ADR-0081](../02.decisions/0081-current-site-identity-and-rendering.md)).
- **Stable identity versus area in the path**: an article path carries no area,
  so a reclassification does not change the article's address.
- **Static hosting versus server features**: the site runs on static hosting without a server (Portability under 확인 기준).

#### 컴포넌트 및 데이터 흐름

Container view. Scope: the parts inside the source and the public build.
Audience: maintainers changing the site or its build. Legend: a box is a
container with its technology; an arrow names the data and its direction.

```mermaid
flowchart TB
  content[content/<br/>authored Markdown]
  config[config/<br/>site configuration TOML]
  preflight[scripts/build/<br/>preflight generators and validators, Node.js]
  generated[src/generated/ and public/<br/>route map, search index, taxonomy, SEO, OG images]
  app[src/<br/>Next.js App Router, React, static export]
  out[out<br/>static HTML, CSS, JS]
  deploy[.github/workflows/pages-build-deploy.yml<br/>GitHub Actions]
  public[GitHub Pages<br/>external]
  content -- Markdown and front matter --> preflight
  config -- site parameters --> preflight
  preflight -- generated JSON and assets --> generated
  content -- article bodies --> app
  generated -- route map and indexes --> app
  app -- next build export --> out
  out -- verified artifact --> deploy
  deploy -- deploys --> public
```

Interfaces:

- Content is the input and never written by the build; generators write only
  `src/generated/` and `public/`.

- A publication pull request changes only `content/**`, its post assets,
  `config/content/**` and `src/generated/knowledge-disclosure.json`.

The Search media producer consumes the same profile-selected route set as its
text index. Valid authored media takes precedence over an approved exact
registration, then a primary-Area scope, then a form scope
(`scripts/lib/media/common-search-media.mjs`). A result without eligible media
fails generation; no exception path exists. Decorative common images keep an
empty alt beside localized classification. The other optional representative
slots in REQ-0006-IF-0005 keep their own authored-source, rights and visual
scope; this Search rule does not approve project replacements.

#### 배포·운영 토폴로지

Normal flow:

1. A pull request into `main` runs `.github/workflows/ci.yml`. It classifies the
   changes and runs the publication checks, the code checks and the document
   gate that apply.
2. A merge to `main` runs `.github/workflows/pages-build-deploy.yml`: it builds
   and verifies that commit, uploads only the public artifact, deploys it to
   GitHub Pages and checks the live manifest and HTML signature.
3. The same push runs `.github/workflows/release.yml`, where Release Please opens
   or updates its release pull request.

The local build runs the preflight steps of
`scripts/build/preflight.mjs` and then `next build`.

Failure and recovery:

- A Search result without eligible media fails generation; no exception path
  exists.
- A retired or mistyped URL returns the ordinary 404 page
  (`src/app/not-found.tsx`).
- CI's publication checks reject a route map that disagrees with its content
  (`npm run verify:route-map`).
- A failure inside the public build is not observable from the source
  repository.

#### 지속 운영 문서 승격 계획

[REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) already names the durable owners of this structure: the product contract `PRODUCT.md`, the design contract `DESIGN.md`, the content publish runbook RUN-0002 and the [deploy runbook](../../05.operations/03.runbooks/0003-deploy.md).

## 적용과 확인

### 적용 방법

This description is the current web product architecture (`status:
active`). Its decisions are listed in the
[Decisions index](../02.decisions/README.md), among them
[Current site identity and rendering](../02.decisions/0081-current-site-identity-and-rendering.md).

### 확인 기준

Quality scenarios:

| Attribute      | Scenario                                                            | Mechanism                                                                             | Status   |
| :------------- | :------------------------------------------------------------------ | :------------------------------------------------------------------------------------ | :------- |
| Accessibility  | A keyboard reader uses any page in either theme                     | `tests/e2e/a11y-smoke.spec.ts`, `scripts/validate/export/validate-theme-symmetry.mjs` | observed |
| Consistency    | A route, its generated map and its content agree                    | `scripts/build/generate-route-map.mjs` `--check` in the pre-commit hook               | observed |
| Recoverability | A retired or mistyped URL gives a 404 with search and reading paths | `src/app/not-found.tsx`, `tests/e2e/request-smoke.spec.ts`                            | observed |
| Portability    | The site runs on static hosting without a server                    | `next.config.ts`                                                                      | observed |

Risks:

- The public build is not observable from the source repository; a change to its
  accepted inputs can break delivery without a local signal.
- REQ-0006-NFR-0003 has no enforcing check, so a second owner of a route rule can
  appear unnoticed.

Requirement mapping:

| Requirement       | Status   | Architecture evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| :---------------- | :------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-0006-FR-0001  | observed | `src/app/posts/page.tsx`, `src/app/blog/[[...slug]]/page.tsx`, `src/app/til/[[...slug]]/page.tsx`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| REQ-0006-FR-0002  | observed | `src/components/surfaces/home/HomeSurface.tsx`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| REQ-0006-FR-0003  | partial  | Routes `src/app/categories/[[...slug]]/page.tsx`, `tags`, `series` exist; URL-backed scope and sort are not confirmed in the browsers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| REQ-0006-FR-0004  | observed | `generate-search-index.mjs` writes `/search-index.json`, `search-engine.ts` fetches it and the localized Search pages render `SearchLanding`; every result needs eligible media before its six-field public thumbnail is emitted (media rule under 컴포넌트 및 데이터 흐름)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| REQ-0006-FR-0005  | partial  | `src/app/[lang]/`, `src/lib/motion.ts`, `tests/e2e/theme-persistence.spec.ts`; each named state is not checked one by one                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| REQ-0006-FR-0006  | partial  | Token symmetry is checked by `scripts/validate/export/validate-theme-symmetry.mjs`; the visual identity is intended in PROD-ADR-0081                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| REQ-0006-FR-0007  | partial  | `scripts/lib/content/public-content-boundary.mjs` classifies each reference under Q-04: general tool paths in prose, code and titles and other repositories' URLs are allowed. A link, image, HTML or CSS URL, wiki target or frontmatter reference that resolves into a workspace or tool root or out of `content/`, this repository's GitHub file URL, the checkout path, a private writing-workspace root or a `file:`/`obsidian:` locator is refused. A target that only becomes internal after a second decode needs review. `scripts/validate/content/validate-content-contracts.mjs` applies it to every content file including Home, and the build preflight runs it. The export scanner checks private writing-workspace roots, private provenance, this repository's file URLs and the checkout path; whole-artifact parity is pending |
| REQ-0006-FR-0008  | observed | `scripts/lib/content/content-selection.mjs` selects every document in development and only boolean `draft: false` in production. It rejects a missing or non-boolean `draft` in both profiles                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| REQ-0006-FR-0009  | partial  | `content-classification-dictionary.json` keeps content kinds, domains, Knowledge Areas (17 `cs2023` plus the local `qc` and `rob`) and views apart. `src/lib/content/series-catalog.ts` maps a series title to its catalog slug. Hiding unselected draft members is not yet checked                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| REQ-0006-FR-0010  | partial  | `src/lib/metadata/route-alternates.ts` treats only real translations of the same authored bundle as locale alternates. Whether an English edition reads naturally is a review duty, intended                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| REQ-0006-IF-0001  | observed | `next.config.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| REQ-0006-IF-0002  | observed | `tests/e2e/request-smoke.spec.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| REQ-0006-IF-0003  | observed | `src/app/not-found.tsx`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| REQ-0006-IF-0004  | observed | `src/lib/content/current-route-projection.ts`, `src/lib/content/posts-area-navigation.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| REQ-0006-IF-0005  | partial  | `scripts/build/generate-thumbnail-registry.mjs`; the rights and visual review is an author step, intended                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| REQ-0006-NFR-0001 | observed | `tests/e2e/a11y-smoke.spec.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| REQ-0006-NFR-0002 | partial  | Route map `--check` and document governance enforce part; agreement of prose and code is a review duty, intended                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| REQ-0006-NFR-0003 | intended | No single mechanism enforces one owner per route or media rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

Observed means the cited file exists and implements the requirement as read;
it is not an execution PASS. Partial rows name the part that is only intended.

## 관계와 출처

### 관련 문서

- requires: [Editorial Notebook Product Requirements](../../01.requirements/0006-full-blog-redesign-ia.md)
- defines: [Current site identity and rendering](../02.decisions/0081-current-site-identity-and-rendering.md)
- relates: Workspace control plane AD-0001 and Learning system AD-0007, in the private source repository

### 외부 근거

No external source; the statements rest on the repository paths cited above.
