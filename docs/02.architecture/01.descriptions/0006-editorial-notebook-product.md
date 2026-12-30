---
title: "Editorial Notebook Product Architecture"
version: "2.5.0"
type: "sdlc/product-architecture-description"
status: "active"
owner: "architect"
updated: "2026-12-30"
artifact_id: "PROD-AD-0006"
adoption: "updated to reflect the renewed standalone bilingual blog (SPEC-0003) after business-site and API separation into hy-business.web"
layer: "architecture"
scope:
  subject: "site"
  layer: "product"
---

# Editorial Notebook Product Architecture

## 문서 개요

### 목적과 독자

This description covers the product-change and requirement-traceability view of
the public web product specified by
[REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) and the retired
`SPEC-0003` (indexed in [Stage 03](../../03.specs/README.md)): a statically
exported bilingual (`ko` / `en`) Next.js App Router blog built from authored
Markdown under `content/`, styled by `@buenhyden/design-system`, with six
editorial topics, URL-synced `/[locale]/archive/` filtering, client-side `⌘K`
weighted search, DRP-governed entry readers, and first-class profile routes.

The persistent implemented baseline architecture of the web application and its
build-time pipeline is owned by
[WS-AD-0005](../../00.workspace/02.architecture/01.descriptions/0005-buenhyden-web-application.md)
and
[WS-AD-0006](../../00.workspace/02.architecture/01.descriptions/0006-buenhyden-content-and-export-pipeline.md).
Each statement below is either observed in this repository, with the path that
shows it, or intended, meaning only a document states it. The visual and motion
identity is owned by [DESIGN.md](../../../DESIGN.md) and
[PROD-ADR-0081](../02.decisions/0081-current-site-identity-and-rendering.md).

### 책임과 적용 범위

| arc42 concern            | Answered in                                                                                                 |
| :----------------------- | :---------------------------------------------------------------------------------------------------------- |
| Goals and requirements   | [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) and the Requirement Mapping under 확인 기준 |
| Constraints              | 입력과 전제 below; [PROD-ADR-0081](../02.decisions/0081-current-site-identity-and-rendering.md)             |
| Context and scope        | 설계 대상과 제품 경계 below                                                                                 |
| Solution strategy        | 설계 대상과 제품 경계 below                                                                                 |
| Building blocks          | 컴포넌트 및 데이터 흐름 below                                                                               |
| Runtime                  | 배포·운영 토폴로지 below; the exported site has no server runtime                                           |
| Deployment               | 배포·운영 토폴로지 below                                                                                    |
| Crosscutting concepts    | Quality scenarios under 확인 기준                                                                           |
| Architecture decisions   | [Decisions index](../02.decisions/README.md)                                                                |
| Quality requirements     | Quality scenarios under 확인 기준; REQ-0006 NFR rows                                                        |
| Risks and technical debt | Risks under 확인 기준                                                                                       |
| Glossary                 | Route and content terms are defined in `PRODUCT.md`, `DESIGN.md`, and `config/taxonomy/`                    |

## 내용 계약

### 입력과 전제

- `REQ-0006` defines the six-topic editorial blog, URL-synced
  archive facets, `⌘K` locale-partitioned static search, DRP-governed reader,
  profile routes, and pure static SEO/AEO feeds.
- Public deployment, content publication, and `draft: false` transitions need
  explicit operator approval.
- The site has no runtime server and no hosted backend. The former business site
  and Cloudflare Worker engagement API (`PROD-ADR-0102`, `PROD-ADR-0103`,
  `RUN-0023`) were separated into `hy-business.web` and retired here.

### 본문과 규칙

#### 설계 대상과 제품 경계

- The site is a pure static export with no runtime server: `output: "export"`
  and `trailingSlash: true` in `next.config.ts`.
- Visual tokens, typography, motion, and component primitives come from the
  `@buenhyden/design-system` and `@buenhyden/design-tokens` packages
  (`css/themes/blog.css`, `css/optical-typography.css`,
  `styles/parallax-motion.css`, `styles/print-reader.css`) paired with `<head>`
  web-font links (`MaruBuri`, `Pretendard Variable`, `Newsreader`,
  `JetBrains Mono`) in `src/app/layout.tsx`. Operational consumption rules live in
  [GDE-0001](../../05.operations/01.guides/0001-design-system-usage.md).
- Configuration is build-time JSON SSOT under `config/site/`,
  `config/taxonomy/`, and `config/schemas/` (validated by
  `scripts/validate/validate-config-contracts.mjs`).
- Search runs entirely in the browser via `CommandPaletteModal` (`⌘K`) over
  prebuild-generated `public/search-index.ko.json` and
  `public/search-index.en.json` (`scripts/content/generate-static-seo-and-search.mjs`,
  `src/lib/client-search.ts`), with the engine of `@buenhyden/design-system/core/search`.
- This repository builds and deploys the production artifact from `main`
  (`.github/workflows/pages-build-deploy.yml`) with zero repository secrets.
- Comments optionally use GitHub Discussions via Giscus, and optional AdSense
  slots lazy-load via `IntersectionObserver` inside reserved `min-height`
  containers (`src/components/EditorialAdSlot.tsx`).

Context view. Scope: the standalone public blog and its external neighbors.
Audience: maintainers. Legend: a person is a rounded node, a system is a box, an
external system is a box with a dashed border; an arrow names what flows.

```mermaid
flowchart LR
  reader([Reader])
  author([Author])
  source[Private source repository]
  pages[Public Pages repository<br/>buenhyden.github.io]
  giscus[GitHub Discussions via Giscus]
  adsense[Optional Google AdSense]
  author -- writes content and approves --> source
  source -- publication pull requests --> pages
  pages -- serves static ./out --> reader
  reader -- posts comments --> giscus
  reader -- lazy ad slot when configured --> adsense
  classDef external stroke-dasharray: 4 4
  class source,giscus,adsense external
```

Trade-offs:

- **Private registry versus a vendored design system**: installing
  `@buenhyden/design-system` from GitHub Packages makes the version explicit
  and keeps build output out of this repository. In return, builds depend on
  the registry, and pull requests from forks cannot install the package.
- **Prebuild static feeds versus Next.js `route.ts`**: generating `robots.txt`,
  `sitemap.xml`, `rss.{ko,en}.xml`, `feed.xml`, and `search-index.{ko,en}.json`
  during `prebuild` avoids `trailingSlash: true` folder collisions in static
  export.
- **Static hosting versus server features**: every route renders completely
  without a runtime server, with `404.html` handling unknown or retired URLs.

#### 컴포넌트 및 데이터 흐름

Container view. Scope: authored sources, prebuild generators, Next.js static
export, and Pages delivery.

```mermaid
flowchart TB
  content[content/<br/>entries, topics, series, pages Markdown]
  config[config/<br/>site, taxonomy, schemas JSON]
  packages[GitHub Packages<br/>@buenhyden/design-system, design-tokens]
  prebuild[scripts/ prebuild<br/>media manifest, config validation, static SEO & search]
  generated[src/generated/ & public/<br/>image-manifest.json, search-index, RSS, sitemap, robots]
  app[src/<br/>Next.js App Router, content-loader, DRP reader]
  out[out/<br/>verified static HTML, CSS, JS, images]
  deploy[.github/workflows/pages-build-deploy.yml<br/>GitHub Actions]
  public[GitHub Pages<br/>external]
  content -- Markdown & frontmatter --> prebuild
  config -- site, taxonomy & JSON schemas --> prebuild
  prebuild -- generated manifest & static feeds --> generated
  content -- sanitized Markdown AST --> app
  packages -- theme CSS & UI primitives --> app
  generated -- manifests & static assets --> app
  app -- next build export --> out
  out -- verify:export passed --> deploy
  deploy -- deploys --> public
```

Interfaces:

Detailed route tables, component/design-system layers (`SurfacePrimitives.tsx`,
`hy-ds-css` `@source "./design-system.txt"`), and build/export script contracts
(`build-content-media.mjs` -> `image-manifest.json` & `story-manifest.json`,
`set-export-html-lang.mjs`, `verify-static-export.mjs`) are owned by
[WS-AD-0005](../../00.workspace/02.architecture/01.descriptions/0005-buenhyden-web-application.md)
and
[WS-AD-0006](../../00.workspace/02.architecture/01.descriptions/0006-buenhyden-content-and-export-pipeline.md).
In summary:

- `content/` is read-only input during build; prebuild/postbuild scripts write
  only generated manifests under `src/generated/`, static feeds/indexes under
  `public/`, and patched locale HTML under `./out/`.
- `src/lib/content-loader.ts` and `src/lib/site-data.ts` keep raw
  `config/taxonomy/` and `config/schemas/` JSON out of client bundles, enforce
  `TOPIC_PROFILE_POLICY` (DRP) and `rehype-sanitize` allowlists, and compute
  bidirectional backlinks across `entries <-> projects <-> skills <-> experiences`.
- `scripts/audit/verify-static-export.mjs` gates `./out/` before upload for
  `.nojekyll`, `404.html`, real image dimensions, link integrity, KO/EN
  isolation, safe JSON-LD, zero raw `mailto:` on About, and public-boundary
  compliance.

#### 배포·운영 토폴로지

Condensed GitFlow branching, non-duplicating CI tiers, single-build GitHub
Pages deployment (`pages-build-deploy.yml`), and Release Please (`release.yml`)
are owned by
[WS-AD-0004](../../00.workspace/02.architecture/01.descriptions/0004-git-ci-and-release-delivery.md)
and
[Quality Policy](../../00.workspace/04.quality/0002-quality.md#ci-gate-placement).

Failure and recovery:

- Invalid frontmatter, unregistered tags, or schema violations fail `prebuild`
  before `next build`.
- Any broken link, missing image, cross-locale leak, or business/dev artifact
  fails `npm run verify:export` before artifact upload.
- Unknown or retired URLs resolve through `out/404.html` (`src/app/not-found.tsx`).

#### 지속 운영 문서 승격 계획

Durable product, design, baseline architecture, and operational rules live in
[PRODUCT.md](../../../PRODUCT.md), [DESIGN.md](../../../DESIGN.md),
[WS-AD-0005](../../00.workspace/02.architecture/01.descriptions/0005-buenhyden-web-application.md),
[WS-AD-0006](../../00.workspace/02.architecture/01.descriptions/0006-buenhyden-content-and-export-pipeline.md),
[GDE-0001](../../05.operations/01.guides/0001-design-system-usage.md),
[GDE-0002](../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md),
[POL-0001](../../05.operations/02.policies/0001-public-boundary-and-privacy-policy.md), and
[RUN-0003](../../05.operations/03.runbooks/0003-deploy.md).

## 적용과 확인

### 적용 방법

This architecture description is `active` for the renewed standalone blog
that `SPEC-0003` delivered. Related decisions are indexed in
[Decisions index](../02.decisions/README.md).

### 확인 기준

Quality scenarios:

| Attribute     | Scenario                                                        | Mechanism                                                                                                                                                      | Status   |
| :------------ | :-------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------- |
| Accessibility | Keyboard and screen-reader navigation across light/dark themes  | `tests/e2e/{static-export,functional-and-a11y}.spec.ts`, single `<main>`, single `viewport.colorScheme` meta, mobile non-clipping carousel, modal `aria-label` | observed |
| Security      | Untrusted HTML or unsafe URLs in Markdown or JSON-LD            | `rehype-sanitize` allowlist, `src/lib/safe-json-ld.ts`, `tests/integration/markdown-pipeline.integration.test.ts`, `tests/unit/safe-json-ld.unit.test.ts`      | observed |
| Integrity     | Zero broken links, missing images, or cross-locale search leaks | `scripts/audit/verify-static-export.mjs`, `tests/contracts/content-and-boundary.contract.test.ts`                                                              | observed |
| Portability   | Static build without runtime server or repository secrets       | `next.config.ts`, `package-lock.json`, `npm run test:workflows`                                                                                                | observed |

Risks:

- Local verification does not replace GitHub Actions hosted execution or live
  GitHub Pages CDN propagation; live checks remain in `smoke_post_deploy`.
- Dependabot cannot read the private packages, so design-system updates need a
  manual pull request.

Requirement mapping:

| Requirement             | Status   | Architecture evidence                                                                                                                                     |
| :---------------------- | :------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-0006-FR-0001        | observed | `config/taxonomy/{topics-and-facets,rendering-profiles}.json`, `src/lib/content-loader.ts`                                                                |
| REQ-0006-FR-0002        | observed | `src/components/HomeLandingView.tsx`, `src/app/globals.css`, `tests/e2e/{static-export,functional-and-a11y}.spec.ts`                                      |
| REQ-0006-FR-0003        | observed | `src/app/[locale]/archive/page.tsx`, `src/components/ArchiveHubView.tsx`                                                                                  |
| REQ-0006-FR-0004        | observed | `scripts/content/generate-static-seo-and-search.mjs`, `src/lib/client-search.ts`, `src/components/BlogShell.tsx`                                          |
| REQ-0006-FR-0005        | observed | `src/app/layout.tsx`, `src/i18n/{ko,en}.ts`, `tests/e2e/{static-export,functional-and-a11y}.spec.ts`                                                      |
| REQ-0006-FR-0006        | observed | `package.json`, `src/app/layout.tsx`, `scripts/audit/verify-static-export.mjs`                                                                            |
| REQ-0006-FR-0007        | observed | `scripts/validation/validate-repository-boundary.mjs`, `scripts/audit/verify-static-export.mjs`                                                           |
| REQ-0006-FR-0008        | observed | `scripts/validate/validate-config-contracts.mjs`, `scripts/validate/content/validate-draft-guard.mjs`                                                     |
| REQ-0006-FR-0009        | observed | `src/lib/content-loader.ts`, `src/lib/safe-json-ld.ts`, `tests/integration/markdown-pipeline.integration.test.ts`, `tests/unit/safe-json-ld.unit.test.ts` |
| REQ-0006-FR-0010        | observed | `src/lib/seo.ts`, `scripts/audit/verify-static-export.mjs`                                                                                                |
| REQ-0006-FR-0011        | observed | `src/app/[locale]/pages/{about,projects,skills}/`, `src/app/[locale]/privacy/page.tsx`                                                                    |
| REQ-0006-IF-0001..0004  | observed | `next.config.ts`, `scripts/media/build-content-media.mjs`, `src/components/EditorialAdSlot.tsx`                                                           |
| REQ-0006-NFR-0001..0003 | observed | `tests/e2e/{static-export,functional-and-a11y}.spec.ts`, `.github/scripts/validate-pages-workflow.test.mjs`                                               |

## 관계와 출처

### 관련 문서

- `requires`: [Editorial Notebook Product Requirements](../../01.requirements/0006-full-blog-redesign-ia.md) — durable product requirements (`REQ-0006`).
- `defines`: [Current site identity and rendering](../02.decisions/0081-current-site-identity-and-rendering.md) — active site identity and rendering ADR.
- `related`: [buenhyden.github.io Web Application Architecture](../../00.workspace/02.architecture/01.descriptions/0005-buenhyden-web-application.md) — persistent baseline frontend, routing, and design-system architecture.
- `related`: [buenhyden.github.io Content and Export Pipeline](../../00.workspace/02.architecture/01.descriptions/0006-buenhyden-content-and-export-pipeline.md) — persistent baseline build-time content, media, SEO, and static export pipeline.
- `related`: [Condensed GitFlow, Tiered CI, and Release Delivery Architecture](../../00.workspace/02.architecture/01.descriptions/0004-git-ci-and-release-delivery.md) — CI tiers and GitHub Pages delivery topology.
- `related`: Renewed Editorial Blog Spec (`SPEC-0003`, retired; indexed in [Stage 03](../../03.specs/README.md))
- `operates`: [Design system usage guide](../../05.operations/01.guides/0001-design-system-usage.md) — `@buenhyden/design-system` operational usage and guard checks.
- `operates`: [Web implementation and content pipeline guide](../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) — local implementation and content pipeline procedures.
- `requires`: [Public boundary, security, and privacy policy](../../05.operations/02.policies/0001-public-boundary-and-privacy-policy.md) — public-boundary and privacy rules.
- `operates`: [Deploy runbook](../../05.operations/03.runbooks/0003-deploy.md) — deployment and post-deploy verification steps.

### 외부 근거

No external source; the statements rest on the repository paths cited above.
