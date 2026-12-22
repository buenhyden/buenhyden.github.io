---
title: "Editorial Notebook Product Architecture"
version: "2.4.6"
type: "sdlc/product-architecture-description"
status: "active"
owner: "architect"
updated: "2026-12-22"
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

This description covers the public web product that
[REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) and
the retired `SPEC-0003` (indexed in [Stage 03](../../03.specs/README.md)) specified: a
statically exported bilingual (`ko` / `en`) Next.js App Router blog built from
authored Markdown under `content/`, styled by the
`@buenhyden/design-system` package, with six editorial topics,
URL-synced `/[locale]/archive/` filtering, client-side `⌘K` weighted search,
DRP-governed entry readers, and first-class profile routes.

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
  (`css/themes/blog.css`, `css/typography-maruburi.css`,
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
  `src/lib/client-search.ts`).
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

- `content/` is read-only input during build; prebuild scripts write only
  `src/generated/image-manifest.json` and static files under `public/`.
- `src/lib/content-loader.ts` parses Korean (`*.md`) and English (`*.en.md`)
  strictly partitioned by `locale`, enforces `TOPIC_PROFILE_POLICY` (DRP),
  renders dual-theme Shiki code blocks, sanitizes HTML via `rehype-sanitize`
  with a strict `https:/http:/mailto:` protocol allowlist, and computes
  bidirectional backlinks across `entries <-> projects <-> skills <-> experiences`.
- `src/lib/site-data.ts` caches per-locale bundles, `src/generated/image-manifest.json`,
  and `config/site/author.config.json` on the build/server side so raw
  `config/taxonomy/` and `config/schemas/` JSON never enters client bundles.
- `scripts/audit/verify-static-export.mjs` audits `./out/` for `.nojekyll`,
  `404.html`, real non-zero image sizes, zero broken internal links, zero
  cross-locale leakage, safe JSON-LD, zero raw `mailto:` on About, and zero
  business or dev/sandbox artifacts.

#### 배포·운영 토폴로지

Normal flow ("develop on `feature/*`, integrate on `dev`, deploy from `main`"):

1. Every pull request runs `.github/workflows/ci.yml` common gate
   `commit_and_boundary` (single-owner `validate:boundary`, changed-file
   Prettier `--check`, PR-title Commitlint, and a Commitlint range check on non-promotion PRs) and
   classifies changed paths into four buckets (`app_code`, `content_config`,
   `docs_gov`, `workflows`).
2. A feature pull request into `dev` runs Fast Integration Tier (`cache: "npm"`):
   only affected fast jobs execute (`code` [lint, typecheck, public copy, unit,
   integration; plus `test:workflows` when `.github/**` changed], `documents`
   [Stage 99 profiles, `validate-cross-links`, 5x index parity, package
   coherence, agent imports, lifecycle range], and `content_contracts` [schemas,
   draft guard, content structure, corpus contracts])
   — skipping heavy static export builds and Playwright Chromium E2E.
3. A promotion pull request from `dev` into `main` runs Release/Promotion Tier:
   `release_verification` (only when app/content/workflow paths changed: draft
   guard, content structure, single `npm run build` [auto `prebuild`], `verify:export`, cached
   `.next/cache` & Playwright Chromium `test:e2e`), `documents` lifecycle range
   check, and `validate-pages-contract.yml` (`validate`) — skipping redundant
   `code` checks already gated on `dev` and skipping `release_verification` on
   docs-only promotions. Urgent `hotfix/*` and `publication/*` pull requests
   target `main` directly (running all affected tiers) and sync back into `dev`.
4. A site-affecting merge to `main` (or approved `workflow_dispatch`) runs
   `.github/workflows/pages-build-deploy.yml` (non-site docs/governance/test
   pushes are skipped via `paths-ignore`): clean provenance
   rebuild (single `npm run build` [auto `prebuild`] -> `verify:export`),
   SHA-256 artifact audit, `actions/upload-pages-artifact` (`path: ./out`) ->
   `actions/deploy-pages` -> `smoke_post_deploy` (without repeating lint, unit
   tests, or Playwright E2E).
5. Release metadata is maintained via `.github/workflows/release.yml` on `main`,
   and Dependabot opens weekly dependency PRs against `dev`.

Failure and recovery:

- Invalid frontmatter, unregistered tags, or schema violations fail `prebuild`
  before `next build`.
- Any broken link, missing image, cross-locale leak, or business/dev artifact
  fails `npm run verify:export` before artifact upload.
- Unknown or retired URLs resolve through `out/404.html` (`src/app/not-found.tsx`).

#### 지속 운영 문서 승격 계획

Durable product, design, and operational rules live in
[PRODUCT.md](../../../PRODUCT.md), [DESIGN.md](../../../DESIGN.md),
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
| REQ-0006-FR-0010        | observed | `src/lib/seo.ts`                                                                                                                                          |
| REQ-0006-FR-0011        | observed | `src/app/[locale]/pages/{about,projects,skills}/`, `src/app/[locale]/privacy/page.tsx`                                                                    |
| REQ-0006-IF-0001..0004  | observed | `next.config.ts`, `scripts/media/build-content-media.mjs`, `src/components/EditorialAdSlot.tsx`                                                           |
| REQ-0006-NFR-0001..0003 | observed | `tests/e2e/{static-export,functional-and-a11y}.spec.ts`, `.github/scripts/validate-pages-workflow.test.mjs`                                               |

## 관계와 출처

### 관련 문서

- requires: [Editorial Notebook Product Requirements](../../01.requirements/0006-full-blog-redesign-ia.md)
- defines: [Current site identity and rendering](../02.decisions/0081-current-site-identity-and-rendering.md)
- relates: Renewed Editorial Blog Spec (`SPEC-0003`, retired; indexed in [Stage 03](../../03.specs/README.md))
- relates: [Design system usage guide](../../05.operations/01.guides/0001-design-system-usage.md)
- relates: [Web implementation and content pipeline guide](../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md)
- relates: [Public boundary, security, and privacy policy](../../05.operations/02.policies/0001-public-boundary-and-privacy-policy.md)
- relates: [Deploy runbook](../../05.operations/03.runbooks/0003-deploy.md)

### 외부 근거

No external source; the statements rest on the repository paths cited above.
