---
title: "buenhyden.github.io Web Application, Routing, and Design System Architecture"
version: "1.2.0"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2026-12-31"
artifact_id: "WS-AD-0005"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# buenhyden.github.io Web Application, Routing, and Design System Architecture

## 문서 개요

### 목적과 독자

This description documents the persistent baseline architecture of the
implemented `buenhyden.github.io` web application: its Next.js App Router
static route map, bilingual (`ko` / `en`) layout and i18n layers, design-system
CSS/component composition, and client-side interactive surfaces. It is written
for maintainers, `architect`, `frontend-implementer`, `qa-engineer`, and
reviewers working on `src/`, `config/site/`, and browser verification.

### 책임과 적용 범위

This document owns the persistent implemented frontend architecture of
`buenhyden.github.io` (`src/app/**`, `src/components/**`, `src/i18n/**`,
`src/lib/{archive,client-search,count-text,home,paging,period,series,streams,topics}.ts`).
Build-time content loading, media manifests, SEO/search generation, and static
export auditing are owned by
[WS-AD-0006](0006-buenhyden-content-and-export-pipeline.md). Product intent and
visual design rules remain owned by [`PRODUCT.md`](../../../../PRODUCT.md) and
[`DESIGN.md`](../../../../DESIGN.md); in-flight product design changes and
requirement traceability live in [Stage 02](../../../02.architecture/README.md).

## 내용 계약

### 입력과 전제

- The site runs as a pure static export (`output: "export"`,
  `trailingSlash: true`, `images: { unoptimized: true }`, `agentRules: false`,
  `cacheComponents: false` in `next.config.ts`) with no runtime server.
- Visual tokens, themes, motion, typography, and core UI primitives are consumed
  from `@buenhyden/design-system` and `@buenhyden/design-tokens` (operational
  rules in [GDE-0001](../../../05.operations/01.guides/0001-design-system-usage.md)).
- Site metadata, author links, and Giscus configuration are read from build-time
  JSON SSOT under `config/site/`. `BlogShell.tsx` builds the navigation menus
  with labels from `src/i18n/`.

### 본문과 규칙

#### 이해관계자와 관심사

| Stakeholder              | Primary Concerns                                                                                        | Web Application Surface                                                               |
| :----------------------- | :------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------ |
| Readers (KO & EN)        | Fast cold load, light/dark symmetry, keyboard/screen-reader accessibility, accurate `⌘K` search & print | `src/app/[locale]/**`, `BlogShell`, `ArchiveHubView`, `EntryReaderView`               |
| `frontend-implementer`   | Design-system compliance, zero duplicate utility CSS, clear component composition, localized copy SSOT  | `src/app/globals.css`, `src/components/**`, `src/i18n/{ko,en,types}.ts`               |
| `qa-engineer` & a11y     | Responsive parity (`375/768/1440px`), WCAG 2.1 AA contrast & semantics, zero CLS or console errors      | `tests/unit/*.unit.test.tsx`, `tests/e2e/{static-export,functional-and-a11y}.spec.ts` |
| Design-system maintainer | Boxes, chips and headings come from the package; a gap is an upstream issue, not a local wrapper        | `src/components/**`, `.oxlintrc.json`, `hy-ds-guard`                                  |

#### 제어 평면 및 시스템 경계

The frontend is a static React 19 / Next.js 16 App Router application rendered
at build time into HTML and hydrated selectively for interactive islands (theme
toggle, locale switch, `⌘K` search modal, URL-synced archive filters, consent
and lazy ads, Giscus comments, travel maps, and story scroll scenes).

```mermaid
flowchart TB
  DS["@buenhyden/design-tokens + @buenhyden/design-system"] --> CSS["src/app/globals.css + @source ./design-system.txt"]
  SiteCfg["config/site/{site,author}.config.json"] --> AppShell["RootLayout + [locale]/layout + BlogShell"]
  Data["Build-Time Site Data (src/lib/site-data.ts + src/i18n/)"] --> Pages["App Router Static Routes (src/app/[locale]/**)"]
  CSS --> AppShell
  AppShell --> Pages

  Pages --> Islands["Client Interactive Islands"]
  Islands --> Search["CommandPaletteModal (⌘K -> /search-index.{locale}.json)"]
  Islands --> Archive["ArchiveHubView (URL-Synced Topic/Series/Tag/Query Facets)"]
  Islands --> Reader["EntryReaderView (DRP Sections, KaTeX, Shiki, TravelMaps, Giscus)"]
  Islands --> Consent["AdConsent + EditorialAdSlot (Lazy IntersectionObserver)"]
  Islands --> Story["StoryView (2.5D Scroll Parallax + story-manifest.json)"]

  Pages --> Fallback["Unknown / Retired URL -> src/app/not-found.tsx (out/404.html)"]
  CSS -.->|Enforced by| Guards["npm run lint (oxlint DS plugin + hy-ds-guard + hy-ds-css --check)"]
```

Diagram review note: syntax/source reviewed against `next.config.ts`,
`src/app/globals.css`, `src/app/layout.tsx`, `src/app/[locale]/**`, and
`src/components/**`.

Key boundaries:

- **Strict locale isolation**: Korean (`/ko/`) and English (`/en/`) routes share
  one typed dictionary contract (`src/i18n/types.ts`, `ko.ts`, `en.ts`) and
  never mix search indexes, feeds, or entry bodies across locales.
- **No runtime backend or API**: External runtime interactions are limited to
  optional client-side GitHub Discussions (`GiscusComments`, configured from
  `config/site/site.config.json`) and optional lazy-loaded AdSense containers
  (`AdConsent` + `EditorialAdSlot` with reserved `min-height` to prevent CLS).
- **Design-system compliance boundary**: Local components consume upstream
  tokens and primitives; boxes, chips, related links and section headings are
  package components, and a missing part becomes an upstream
  `buenhyden/hy.design-system` issue instead of an ad-hoc override.

#### 구성 요소와 인터페이스

##### Route Topology (`src/app/`)

<!-- DIAGRAM:START id="site-routing-map" type="tree"
mermaid:
flowchart TB
  root["Root<br/>/"] ==> home["Localized home<br/>/ko/ and /en/"]
  home ==> archive["Archive<br/>/archive/"]
  home ==> about["Profile and career<br/>/pages/about/"]
  home ==> projects["Projects<br/>/pages/projects/"]
  home ==> skills["Skills<br/>/pages/skills/"]
  home ==> more["Story and privacy<br/>/story/, /privacy/"]
  archive ==> entry["Entry<br/>/entries/[slug]/"]
  subgraph outside["Outside this repository"]
    business["Business site<br/>separate repository"]
  end
-->

![Site tree: the root address opens the Korean home, the localized home leads to the archive, profile, projects, skills, story and privacy pages, the archive leads to entries, and the business site stays outside this repository](../../assets/site-routing-map.svg)

<!-- DIAGRAM:END -->

The map answers where a reader can go and what this repository serves. Each
page below the root exists once per locale. The business site has no route, link
or asset here, so the map shows it without an edge.

| Route Path                                     | Entry File                                                    | Purpose & Primary View                                                                                                                   |
| :--------------------------------------------- | :------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                            | `src/app/page.tsx`                                            | Root address that renders the Korean home itself, without a redirect                                                                     |
| `/[locale]/`                                   | `src/app/[locale]/page.tsx`                                   | Editorial home: 2.5D mountain ridge parallax hero, 6 topic shelves, featured entry, series, curated list, 4 projects (`HomeLandingView`) |
| `/[locale]/archive/`                           | `src/app/[locale]/archive/page.tsx`                           | URL-synced archive hub filtering by view, topic, series, tag, query, and pagination (`ArchiveHubView`, `SeriesIntro`)                    |
| `/[locale]/entries/[slug]/`                    | `src/app/[locale]/entries/[slug]/page.tsx`                    | DRP-governed article reader with TOC, code/math prose, travel maps, related backlinks, and Giscus (`EntryReaderView`)                    |
| `/[locale]/pages/about/`                       | `src/app/[locale]/pages/about/page.tsx`                       | Author profile & contact surface (no raw `mailto:` exposure) (`ProfileViews`)                                                            |
| `/[locale]/pages/about/experiences/`           | `src/app/[locale]/pages/about/experiences/page.tsx`           | Career timeline linked with entries and projects (`ProfileViews`)                                                                        |
| `/[locale]/pages/projects/` & `[slug]/`        | `src/app/[locale]/pages/projects/{page,[slug]/page}.tsx`      | Paginated project showcase and project detail with backlinks (`ProfileViews`, `ProjectCard`)                                             |
| `/[locale]/pages/about-projects/[legacySlug]/` | `src/app/[locale]/pages/about-projects/[legacySlug]/page.tsx` | Legacy project URL compatibility redirect to canonical `/pages/projects/[slug]/`                                                         |
| `/[locale]/pages/skills/` & `[slug]/`          | `src/app/[locale]/pages/skills/{page,[slug]/page}.tsx`        | Skill catalog and per-skill detail with bidirectional backlinks (`ProfileViews`)                                                         |
| `/[locale]/privacy/`                           | `src/app/[locale]/privacy/page.tsx`                           | Privacy policy and ad consent controls (`AdConsent`)                                                                                     |
| `/[locale]/story/`                             | `src/app/[locale]/story/page.tsx`                             | Interactive 2.5D scroll storytelling surface (`StoryView` + `src/generated/story-manifest.json`)                                         |
| `/404.html`                                    | `src/app/not-found.tsx`                                       | Static fallback for unknown or retired routes (`NotFoundView`)                                                                           |

##### Component & Library Layers (`src/components/`, `src/lib/`, `src/i18n/`)

| Layer                         | Key Modules                                                                                        | Responsibility                                                                                      |
| :---------------------------- | :------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| Shell, navigation & search    | `BlogShell.tsx`, `src/lib/client-search.ts`, `src/lib/topics.ts`                                   | Top floating navigation, archive popover/mobile drawer, theme & locale switch, `⌘K` synonym search  |
| Landing, archive & cards      | `HomeLandingView.tsx`, `ArchiveHubView.tsx`, `EntryCard.tsx`, `ProjectCard.tsx`, `SeriesIntro.tsx` | Editorial rhythm, topic fallback/cover cards, empty-shelf hierarchy, URL-synced filtering & paging  |
| Reader & interactive embeds   | `EntryReaderView.tsx`, `TravelMaps.tsx`, `GiscusComments.tsx`, `JsonLdScript.tsx`                  | DRP section layout, bidirectional backlinks, SVG travel route maps, Discussions, escaped JSON-LD    |
| Story, consent & ads          | `StoryView.tsx`, `AdConsent.tsx`, `EditorialAdSlot.tsx`, `NotFoundView.tsx`                        | Scroll story, consent state, reserved-height ad container                                           |
| Domain view-model helpers     | `src/lib/{archive,count-text,home,image-variant,paging,period,series,streams,topics}.ts`           | Pure sorting, filtering, pagination, responsive image selection, and localized count formatting     |
| Styling & typography contract | `src/app/globals.css`, `src/app/design-system.txt`, `src/app/layout.tsx`                           | Design-token theme CSS, Tailwind v4 `@source` tree-shaking, before-paint theme bootstrap, web fonts |

#### 실행·수명주기 관점

1. **Pre-paint bootstrap**: `RootLayout` injects `createThemeBootstrapScript`
   (`buenhyden-spatial-theme`, skin `blog`) and `READER_MOVED_SCRIPT` before
   first paint so light/dark mode renders without flash or React 19 meta
   hydration warnings.
2. **Static route rendering**: Next.js invokes `generateStaticParams` per locale
   (`ko`, `en`) and slug during `next build --webpack`, emitting standalone HTML
   and static chunks under `./out/`.
3. **Client hydration & search**: On user interaction, `BlogShell` lazy-fetches
   `/search-index.{locale}.json` for `⌘K` weighted + synonym search, and
   `ArchiveHubView` synchronizes filter facets directly with URL query
   parameters for shareable static links.
4. **CSS tree-shaking sync**: Whenever components add or remove `@buenhyden/design-system`
   imports, `npm run ds:css` regenerates `src/app/design-system.txt`, and
   `npm run lint` (`hy-ds-css ... --check`) fails if the list drifts.

#### 품질 속성 및 제약

- **Design-system governance**: Enforced statically via `npm run lint`
  (`oxlint` with `@buenhyden/design-system/eslint-plugin`,
  `hy-ds-guard --platform web`, and `hy-ds-css src/app/design-system.txt src --check`).
- **Accessibility (WCAG 2.1 AA)**: Verified across `375px`, `768px`, and
  `1440px` viewports in light and dark modes by Playwright +
  `@axe-core/playwright` (`tests/e2e/functional-and-a11y.spec.ts`), enforcing
  single `<main>`, keyboard-operable dropdowns/modals, and print-reader layout.
- **Zero-CLS media & ad slots**: Image aspect ratios come from
  `src/generated/image-manifest.json`, and optional ad slots reserve fixed
  `min-height` containers prior to `IntersectionObserver` load.
- **Bundle hygiene**: Build-time JSON schemas and raw taxonomy configs stay in
  server/build modules (`src/lib/site-data.ts`) and never enter client JS
  bundles; CSS bundle size stays bounded by `@source "./design-system.txt"`.

##### Decisions in force

| Decision                                                                                                        | Reason                                                                                                                                                                               | Rejected choice                                                                 | Revisit when                                                                          |
| :-------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------ |
| An entry address is `/[locale]/entries/[slug]/`; the topic is not part of it                                    | Moving an entry to another topic must not change its address                                                                                                                         | The topic in every entry address; one address space for entries and topic pages | Slugs of one locale can no longer stay unique                                         |
| A retired address returns the ordinary `404.html`, without a redirect, alias or stub                            | Kept addresses need a registry and pages that nobody maintains, and a static export has no redirect service                                                                          | A redirect or crosswalk for every old address                                   | A named set of addresses is still in use; it is then added as its own reviewed change |
| Exception: the 14 old project addresses `/[locale]/pages/about-projects/project-1..14/` lead to the new project | Each project page names its old address in `legacySlug`, so the redirect page is generated from content and needs no separate registry; it is `noindex, follow`                      | Dropping them with the other old addresses                                      | The `legacySlug` fields are removed from `content/pages/projects/`                    |
| The design system is installed at an exact version from GitHub Packages                                         | The version in use is explicit and no upstream build output is kept here. In return, a build depends on the registry, a fork cannot install it and Dependabot cannot propose updates | A copy of the built package in this repository                                  | The packages become public, or the registry blocks releases                           |

## 적용과 확인

### 적용 방법

Use this description before adding routes, changing navigation or archive
facets, modifying design-system styling imports, or adding new client
components. Record visual or product-intent changes in
[`DESIGN.md`](../../../../DESIGN.md) and [`PRODUCT.md`](../../../../PRODUCT.md),
and keep `src/app/design-system.txt` synchronized with `npm run ds:css`.

### 확인 기준

```bash
npm run ds:css
npm run lint
npm run typecheck
npm run test:unit
npm run test:e2e
```

## 관계와 출처

### 관련 문서

- `requires`: [`PRODUCT.md`](../../../../PRODUCT.md) — owns durable product purpose, routes, SEO, and AdSense contracts.
- `requires`: [`DESIGN.md`](../../../../DESIGN.md) — owns visual identity, typography, 2.5D parallax, and light/dark design contract.
- `requires`: [Editorial Notebook Product Requirements](../../../01.requirements/0006-full-blog-redesign-ia.md) — owns durable product requirements (`REQ-0006`).
- `operates`: [Design System Usage Guide](../../../05.operations/01.guides/0001-design-system-usage.md) — owns day-to-day `@buenhyden/design-system` adoption and guard checks.
- `related`: [buenhyden.github.io Build-Time Content, Media, SEO, and Export Pipeline](0006-buenhyden-content-and-export-pipeline.md) — details the build-time data, media, search, and static export pipeline feeding this UI.
- `related`: [Workspace Control Plane and Repository Topology](0001-workspace-control-plane.md) — situates `src/` and `config/` in the six-layer workspace topology.
- `related`: [Stage 02 Site Architecture](../../../02.architecture/README.md) — holds designs that are not implemented yet.

### 외부 근거

No external standard overrides this application architecture; runtime invariants
are verified by `tests/unit/`, `tests/e2e/`, and `.oxlintrc.json`.
