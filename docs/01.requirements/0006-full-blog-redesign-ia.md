---
title: "Editorial Notebook Product Requirements"
version: "2.8.5"
type: "sdlc/requirement"
status: "approved"
owner: "requirements-author"
updated: "2026-12-31"
artifact_id: "REQ-0006"
layer: "requirements"
scope:
  subject: "pages"
  layer: "product"
adoption: "Operator request to follow the common document contract (2026-12-23); the story manifest in REQ-0006-IF-0004 approved by the operator (2026-12-24); the home page in REQ-0006-FR-0002 approved by the operator with SPEC-0013 (2026-12-25); the archive in REQ-0006-FR-0003 approved by the operator with SPEC-0013 (2026-12-25); the search in REQ-0006-FR-0004 approved by the operator with SPEC-0014 (2026-12-26)"
---

# Editorial Notebook Product Requirements

## 문서 개요

### 목적과 독자

This package states what the public blog must do for the people listed under
[Stakeholders](#stakeholders). Designers, implementers and reviewers of a site change
read it.

### 책임과 적용 범위

- **In scope**: bilingual (`ko` / `en`) editorial blog, topic portals,
  3-plane 2.5D parallax landing hero, URL-synced `/[locale]/archive/` facets,
  `TOPIC_PROFILE_POLICY` (DRP) reader layouts, locale-partitioned static search
  (`CommandPaletteModal` `⌘K`), first-class profile routes (`about`,
  `about/experiences`, `projects`, `skills`, `privacy`), static SEO/AEO
  metadata & feeds, CLS-safe optional AdSense, accessibility, and static-export
  verification.

## 내용 계약

### 입력과 전제

The inputs are the reader needs below, `PRODUCT.md` and `DESIGN.md`.

### 본문과 규칙

#### Overview

##### Problem and Outcome

Buenhyden (`https://buenhyden.github.io/`) is an authored bilingual (`ko` / `en`)
personal editorial publication, not a KPI dashboard, archive dump, or
commercial landing page. Readers need to explore six curated editorial topics
(`daily`, `travel`, `learning`, `tech`, `making`, `culture`), discover content
through URL-synced faceted archive filtering and an instant locale-partitioned
command-palette search (`⌘K`), read long-form notes in DRP-governed reader
layouts, and browse the author's profile, experiences, projects, and skills in
Korean or English across light and dark themes.

The production source is the Next.js App Router static-export application
(`output: "export"`, `trailingSlash: true`) in this repository, styled by the
`@buenhyden/design-system` package. The separate
business site and optional engagement API have been separated into the private
`hy-business.web` repository and are out of scope for this public blog
repository.

Product positioning, route contracts, and SEO/AdSense rules are owned by
`PRODUCT.md`; visual, typographic, motion, and CLS skin contracts are owned by
`DESIGN.md`; and implementation proof resides in the live source, scripts, and
tests of this repository.

The expected outcome is that a reader explores the six editorial topics, finds
material via `/[locale]/archive/` or `⌘K` search with zero cross-locale leakage,
and reads in Korean or English in either theme with zero broken links or images.
It is measured by the site checks in the Acceptance column of the Requirements
tables (`validate:config-contracts`, `test:contracts`, `test:unit`,
`test:workflows`, `verify:export`, and `test:e2e`).

##### Stakeholders

- **Technical reader**: reaches a `tech`, `learning`, or `making` note and
  follows its TOC, Shiki dual-theme code blocks, series context, and backlinks.
- **Reflective reader**: reads `daily`, `travel`, and `culture` essays in a
  quiet editorial canvas with optional lazy-loaded route maps when `waypoints`
  are present.
- **Returning reader**: retrieves remembered entries via `⌘K` weighted search,
  URL-synced `/[locale]/archive/` facets, topics, or series.
- **Profile visitor**: inspects the author's About, track-separated Experiences
  (`career | personal | study`), Projects, and Skills with anti-harvesting
  contact protection.
- **Author/operator**: publishes reviewed bilingual Markdown under `content/`
  into stable static exports without runtime servers or external secrets.

Requirement responsibilities:

- **Author**: `requirements-author`, the owner of this package.
- **Review**: the Stage 01 roles `tech-reviewer` and `doc-governor` review a
  change for correctness, traceability and governance fit.
- **Acceptance**: the operator approves this package, accepts each implementing
  Spec's criteria in that Spec's Task and separately approves any public
  deployment.

#### Constraints and Exclusions

- **Out of scope**: business site (`hy-business.web`), Cloudflare Worker
  engagement API (`api/`), authentication, dashboards, conversion funnels,
  runtime server features required to render or read any page, and unreviewed
  drafts.
- **Human gate**: public deployment, content publication, and `draft: false`
  transitions require explicit approval.

#### Requirements

##### Functional Requirements

| Requirement ID   | Statement                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Rationale                                                                                                                 | Acceptance                                                                                                                                                                                                                                                                         | Priority |
| :--------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------- |
| REQ-0006-FR-0001 | The publication MUST organize entries across six editorial topics (`daily`, `travel`, `learning`, `tech`, `making`, `culture`) and series under `content/{entries,topics,series,pages}/`, applying `TOPIC_PROFILE_POLICY` (DRP) defaults and allowed profile fallbacks per topic.                                                                                                                                                                                                                              | Serves the outcome under Problem and Outcome: readers recognize topic posture without layout fragmentation.               | `config/taxonomy/{topics-and-facets,rendering-profiles}.json` and `tests/contracts/drp-policy.contract.test.ts` pass.                                                                                                                                                              | Must     |
| REQ-0006-FR-0002 | Home (`/` and `/[locale]/`) MUST present an editorial 3-plane 2.5D parallax cover, single-line CTA, a featured entry, series, picked entries, featured projects and, once three topics have entries, Topic Portal cards (light/dark imagery) for those topics, without becoming a KPI dashboard or promotional landing page.                                                                                                                                                                                   | Serves the outcome under Problem and Outcome: immediate editorial orientation with clean visual hierarchy.                | `tests/e2e/{static-export,functional-and-a11y}.spec.ts` verifies landing layout, 3-plane parallax, the order of the sections, single-line CTA, and zero horizontal overflow across `375px`, `768px`, and `1440px`.                                                                 | Must     |
| REQ-0006-FR-0003 | `/[locale]/archive/` MUST provide URL-synced archive state (`tab`, `topic`, `facet`, `tag`, `sort`, `view`, `q`) using `history.replaceState` over the canonical published corpus for the active locale only.                                                                                                                                                                                                                                                                                                  | Serves the outcome under Problem and Outcome: readers find material without knowing its publication date.                 | `tests/e2e/{static-export,functional-and-a11y}.spec.ts` and `tests/unit/content-loader.unit.test.ts` and `tests/integration/markdown-pipeline.integration.test.ts` verify archive filtering and locale partitioning.                                                               | Must     |
| REQ-0006-FR-0004 | Instant search MUST run client-side through the header `⌘K` `CommandPaletteModal` over static prebuild-generated `public/search-index.ko.json` and `public/search-index.en.json`. It MUST list the documents that hold every word of the query, with Korean particles stripped, in the default order of the design system. Only when there is none, it MUST look for similar results and say so on the screen and to a screen reader. Results MUST NOT be cut, and no document of the other locale may appear. | Serves the outcome under Problem and Outcome: fast retrieval with zero hosted search backend and strict locale isolation. | `tests/unit/content-loader.unit.test.ts` and `tests/integration/markdown-pipeline.integration.test.ts`, `tests/contracts/{content-and-boundary,site-search}.contract.test.ts`, and `scripts/audit/verify-static-export.mjs` verify ranking and zero cross-locale leakage.          | Must     |
| REQ-0006-FR-0005 | Korean and English, light and dark themes (single `viewport.colorScheme` `<meta name="color-scheme" content="light dark">`), keyboard and pointer input, reduced motion (`prefers-reduced-motion`), non-clipping mobile `375px` topic cards, missing media fallbacks, empty states, and long content MUST remain first-class states.                                                                                                                                                                           | Serves the outcome under Problem and Outcome: consistent reading across locales, themes, and devices.                     | `tests/e2e/{static-export,functional-and-a11y}.spec.ts` and `DESIGN.md` accessibility/theme contracts pass.                                                                                                                                                                        | Must     |
| REQ-0006-FR-0006 | The design identity MUST consume the `@buenhyden/design-system` and `@buenhyden/design-tokens` packages (`css/themes/blog.css`, `css/optical-typography.css`, `styles/parallax-motion.css`, `styles/print-reader.css`) paired with `<head>` web-font links (`MaruBuri`, `Pretendard Variable`, `Newsreader`, `JetBrains Mono`), enforcing `>=12px` companion slips and zero dev/sandbox artifacts (`nano-vault-overrides`, `DevPreviewBar`, `sw.js`, `secrets.ts`).                                            | Ensures one visual SSOT shared with the design system and prevents dev-only leaks into production.                        | `scripts/audit/verify-static-export.mjs` and `tests/e2e/{static-export,functional-and-a11y}.spec.ts` pass.                                                                                                                                                                         | Must     |
| REQ-0006-FR-0007 | Published writing MUST come only from `content/**`. Public output MUST NOT expose private source paths, personal raw addresses, secret-like values, business-only roots (`api/`, `business-content/`, `config/business/`, `*.business.tsx?`), or source-only terms.                                                                                                                                                                                                                                            | Protects public/private repository separation and personal privacy.                                                       | `npm run validate:boundary`, `npm run validate:config-contracts`, and `npm run verify:export` pass. No check scans post bodies for private paths, addresses or secrets; the `public-boundary-check` review covers them.                                                            | Must     |
| REQ-0006-FR-0008 | Every published Markdown entry MUST carry valid frontmatter conforming to `config/schemas/*.schema.json` with `draft: false` and registered tags in `config/taxonomy/tag-registry.json`; drafts MUST be blocked from public export.                                                                                                                                                                                                                                                                            | Prevents unfinished drafts or malformed metadata from reaching production.                                                | `npm run validate:config-contracts` and `tests/contracts/content-and-boundary.contract.test.ts` pass.                                                                                                                                                                              | Must     |
| REQ-0006-FR-0009 | Entry rendering MUST sanitize HTML via `rehype-sanitize` with a strict `https:/http:/mailto:` protocol allowlist, escape JSON-LD (`<` -> `\u003c`), compute bidirectional backlinks across `entries <-> projects <-> skills <-> experiences`, and preserve contextual Prev/Next navigation (`?from=all` vs `?from=<topic>`).                                                                                                                                                                                   | Guarantees XSS safety and coherent knowledge navigation across blog entities.                                             | `tests/unit/content-loader.unit.test.ts` and `tests/integration/markdown-pipeline.integration.test.ts` and `scripts/audit/verify-static-export.mjs` pass.                                                                                                                          | Must     |
| REQ-0006-FR-0010 | Each English edition (`*.en.md`) MUST be an authored peer of its Korean document. `alternates.languages` (`hreflang`) MUST be emitted ONLY when the translated counterpart file actually exists.                                                                                                                                                                                                                                                                                                               | Prevents broken `hreflang` alternates and machine-fabricated locale stubs.                                                | `npm run verify:export` compares the `hreflang` links of every exported page with the languages exported for it. For the fixed routes (home, lists, About, privacy, story) this does not show that the Markdown file exists. Review covers whether an English edition is authored. | Must     |
| REQ-0006-FR-0011 | First-class profile routes (`/[locale]/pages/about/`, `/[locale]/pages/about/experiences/` with `career \| personal \| study` tracks, `/[locale]/pages/projects/` & `[slug]` with `featuredRank: 1..4` and static redirects from `/[locale]/pages/about-projects/[legacySlug]/`, `/[locale]/pages/skills/` & `[slug]`, and `/[locale]/privacy/`) MUST render authored Markdown with anti-harvesting contact channels (zero raw `mailto:` in static About HTML).                                                | Gives visitors structured author, experience, project, and skill discovery while preventing automated email harvesting.   | `tests/e2e/{static-export,functional-and-a11y}.spec.ts` and `scripts/audit/verify-static-export.mjs` verify profile routes, legacy project redirects, and zero initial `mailto:` on About.                                                                                         | Must     |
| REQ-0006-IF-0001 | Static export (`output: "export"`, `trailingSlash: true` -> `./out`) MUST remain the delivery model. All SEO artifacts (`robots.txt`, `sitemap.xml`, `rss.ko.xml`, `rss.en.xml`, `feed.xml`) and search indexes (`search-index.{ko,en}.json`) MUST be emitted as pure static files at `prebuild` rather than dynamic `route.ts` handlers.                                                                                                                                                                      | Guarantees zero-server portability on GitHub Pages and avoids `trailingSlash` route collisions.                           | `npm run prebuild`, `npm run build`, `npm run verify:export`, and `tests/e2e/{static-export,functional-and-a11y}.spec.ts` pass.                                                                                                                                                    | Must     |
| REQ-0006-IF-0002 | Retired legacy routes (`/coding-test/`, `/archives/`, `/highlights/`, `/posts/`, `/blog/`, `/til/`) MUST emit no route and resolve through the static `404.html` surface (`src/app/not-found.tsx`) without unverified redirects.                                                                                                                                                                                                                                                                               | Keeps the renewed URL architecture clean without legacy route sprawl.                                                     | `scripts/audit/verify-static-export.mjs` and `tests/e2e/{static-export,functional-and-a11y}.spec.ts` confirm `404` status on unknown paths.                                                                                                                                        | Must     |
| REQ-0006-IF-0003 | `<EditorialAdSlot />` MUST lazy-load Google AdSense via `IntersectionObserver` (`rootMargin: '250px'`) inside reserved `min-height` containers only when `NEXT_PUBLIC_ADSENSE_CLIENT_ID` is configured and the visitor has consented in the footer privacy dialog, where consent can be withdrawn, falling back cleanly to editorial series recommendations when unset, not consented or blocked.                                                                                                              | Prevents CLS layout shifts and keeps every page complete without ads.                                                     | `tests/unit/{editorial-ad-slot,ad-consent}.unit.test.tsx` pass.                                                                                                                                                                                                                    | Must     |
| REQ-0006-IF-0004 | All raster/modern images served by the site MUST live as lightweight locally-converted `.avif`/`.webp` outputs under `public/images/{parallax,thumbnails,content,external,og}/` indexed by `src/generated/image-manifest.json`, or, for the pictures of the story page under `public/images/parallax/story/`, by `src/generated/story-manifest.json`, with zero raw master assets or broken `<img>` references.                                                                                                | Eliminates Git LFS bloat and guarantees fast LCP delivery with verified asset existence.                                  | `scripts/media/build-content-media.mjs`, `scripts/audit/verify-static-export.mjs`, and `tests/e2e/{static-export,functional-and-a11y}.spec.ts` pass.                                                                                                                               | Must     |

##### Quality Requirements

| Requirement ID    | Statement                                                                                                                                                                                                                                                                                     | Rationale                                                                 | Acceptance                                                                                                                 | Priority |
| :---------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------- | :------- |
| REQ-0006-NFR-0001 | Body copy, overlays, and interactive controls MUST meet WCAG AA contrast and keyboard accessibility requirements in both themes, including a single `<main>` landmark, single `<meta name="color-scheme">`, visible focus, accessible search labels (`aria-label`), and usable touch targets. | Ensures comfortable reading and full keyboard operability in both themes. | `tests/e2e/{static-export,functional-and-a11y}.spec.ts` and `DESIGN.md` accessibility checks pass.                         | Must     |
| REQ-0006-NFR-0002 | Product, design, architecture, configuration schemas, implementation, and rendered static export behavior MUST not contradict one another.                                                                                                                                                    | Prevents drift across governed docs, specs, and live code.                | `npm run validate:docs`, `validate-cross-links.mjs`, `npm run typecheck`, `npm run lint`, and `npm run quality:gate` pass. | Must     |
| REQ-0006-NFR-0003 | CI/CD builds MUST use zero repository secrets. The run's own read-only `github.token` installs the design system from GitHub Packages (`packages: read`), verifying `./out` before deployment.                                                                                                | Keeps GitHub Pages delivery reproducible, auditable, and least-privilege. | `npm run test:workflows` passes (`.github/scripts/validate-pages-workflow.test.mjs` and `validate-pages-workflow.mjs`).    | Must     |

#### Traceability

##### Sources

- [Product contract](../../PRODUCT.md)
- [Design contract](../../DESIGN.md)
- [Web application architecture](../00.workspace/02.architecture/01.descriptions/0005-buenhyden-web-application.md) (`WS-AD-0005`)
- [Content and export pipeline](../00.workspace/02.architecture/01.descriptions/0006-buenhyden-content-and-export-pipeline.md) (`WS-AD-0006`)
- Renewed Editorial Blog Spec (`SPEC-0003`, completed and retired; indexed in [Stage 03](../03.specs/README.md))
- [Design system usage guide](../05.operations/01.guides/0001-design-system-usage.md) (`GDE-0001`)
- [Web implementation and content pipeline guide](../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) (`GDE-0002`)
- [Public boundary, security, and privacy policy](../05.operations/02.policies/0001-public-boundary-and-privacy-policy.md) (`POL-0001`)
- [Deploy runbook](../05.operations/03.runbooks/0003-deploy.md) (`RUN-0003`)
- [Repository router](../../README.md)

##### Verification Links

Acceptance rules:

- `npm run lint` and `npm run typecheck` pass.
- `npm run test:contracts`, `npm run test:unit`, and `npm run test:workflows` pass.
- `npm run build` (automatically running `prebuild` once), `npm run verify:export`, and `npm run test:e2e` pass.
- `npm run validate:boundary`, `npm run validate:config-contracts`, `npm run validate:docs`, and `node scripts/validation/validate-cross-links.mjs` pass.

Verification method:

- Each npm script is decided by exit code `0` from the repository root.
- `SPEC-0003` delivered this requirement and is retired. A later change records its evidence in its own Task, and the operator decides acceptance there.

| Requirement group                           | Current owner                                                                                                                                                            | Proof signal                                                                                                |
| :------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| Product purpose, routes, SEO/AEO, AdSense   | `PRODUCT.md`                                                                                                                                                             | Route contracts, feeds, sitemap, metadata, and AdSense fallback                                             |
| Visual, typography, parallax, CLS, a11y     | `DESIGN.md`; `package.json`; `GDE-0001`                                                                                                                                  | `css/themes/blog.css`, `css/optical-typography.css`, `styles/parallax-motion.css`, E2E visual & a11y checks |
| Content, taxonomy, and config schemas       | `config/{site,taxonomy,schemas}/`; `scripts/validate/validate-config-contracts.mjs`; `POL-0001`                                                                          | Schema validation, DRP policy, tag registry, draft guard, public boundary                                   |
| Loader, search, sanitize, and static export | `src/lib/{content-loader,client-search,seo,safe-json-ld}.ts`; `scripts/content/generate-static-seo-and-search.mjs`; `scripts/audit/verify-static-export.mjs`; `GDE-0002` | Unit tests, contract tests, `./out` export audit, Playwright E2E                                            |
| Self-contained GitHub Pages delivery        | `.github/workflows/pages-build-deploy.yml`; `docs/05.operations/03.runbooks/0003-deploy.md`                                                                              | `npm run test:workflows` and hosted Pages smoke checks                                                      |

## 적용과 확인

### 적용 방법

A Spec that changes the site names the requirement IDs it implements; it does not
restate them.

### 확인 기준

Each requirement passes the check in its Acceptance column.

## 관계와 출처

### 관련 문서

The upstream and implementing documents are linked under [Sources](#sources) and
[Verification Links](#verification-links).

### 외부 근거

No external source sets a requirement here.
