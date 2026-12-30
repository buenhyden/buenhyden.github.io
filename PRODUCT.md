# Product Specification: Buenhyden Personal Editorial Blog

<!-- impeccable:product-schema 1 -->

> **Repository scope — 2026-12-19, revision 2.2.0.**
> This repository owns, builds, verifies, and delivers the standalone bilingual
> personal blog at `https://buenhyden.github.io/`. All business-site content,
> configuration, API routes, and deploy workflows have been separated into the
> private `hy-business.web` repository and are refused by the public boundary check.
> Visual tokens, typography, 3-plane parallax, and CLS container rules live in [DESIGN.md](DESIGN.md).

## 1. Product Purpose

Buenhyden is a calm, bilingual (`ko` / `en`) personal editorial archive for
software engineering notes, AI agent architecture studies, learning logs,
project retrospectives, career/study timelines, and everyday writing.

## 2. Canonical Information Architecture & Routes

All public routes are statically exported to `./out/` with `trailingSlash: true`:

| Route                                                            | Purpose                                                                                                                                                                                                                                                                                                                                                                              |
| :--------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                                              | Root Korean Active-Theme LCP landing                                                                                                                                                                                                                                                                                                                                                 |
| `/[locale]/`                                                     | Bilingual (`ko`, `en`) Active-Theme LCP landing with the topics that have entries (from three topics on), a featured entry, series, six picked entries, and 4 cross-domain featured projects                                                                                                                                                                                         |
| `/[locale]/archive/`                                             | URL-synced archive in three views (`?tab=`: entries, series, tags) with `?topic=`, the filter of the topic in `?facet=`, `?tag=`, `?sort=`, `?view=`, `?q=` and `?page=` via `history.replaceState`, 9 entries per page                                                                                                                                                              |
| `/[locale]/entries/[slug]/`                                      | `DRP`-governed article reader with font-size switcher, scalable TOC, contextual `?from=all` vs `?from=<topic>` Prev/Next stream, the other parts of its series (`2/4`), optional key points and topic block, two entries of the same topic, lazy `TravelMaps` (`RouteMap`, when `waypoints` exist), bidirectional backlinks, CLS-safe `<BlogEditorialAdSlot />`, and Giscus comments |
| `/[locale]/pages/about/`                                         | Author profile + interactive anti-harvesting `<ContactChannelsCard />` (zero raw `mailto:` in exported HTML), and turning points from the career data                                                                                                                                                                                                                                |
| `/[locale]/pages/about/experiences/`                             | Career grouped by the year of the end, with a jump to a year (`#year-2024`, `#year-present`) and a `career \| personal \| study` track filter in `?track=`                                                                                                                                                                                                                           |
| `/[locale]/pages/projects/` & `/[locale]/pages/projects/[slug]/` | 14 semantic project retrospectives with cross-domain `featuredRank: 1..4`, `<ExternalLinksBar />`, and bidirectional backlinks; the list syncs `?q=`, `?domain=`, `?year=`, `?visibility=` and `?page=`, 6 projects per page                                                                                                                                                         |
| `/[locale]/pages/about-projects/[legacySlug]/`                   | Backward-compatible static redirects from `project-1..14` to semantic project slugs (`noindex, follow`)                                                                                                                                                                                                                                                                              |
| `/[locale]/pages/skills/` & `/[locale]/pages/skills/[slug]/`     | 6 technical domains organized into 3 contextual tiers (`production`, `personal`, `learning`) with evidence backlinks to projects and entries, counted on each card                                                                                                                                                                                                                   |
| `/[locale]/privacy/`                                             | Cookie & AdSense disclosure                                                                                                                                                                                                                                                                                                                                                          |
| `/[locale]/story/`                                               | Story in six scenes, linked below the home cover and listed in the sitemap; absent from the menu and the search inside the site                                                                                                                                                                                                                                                      |
| `/404.html`                                                      | Editorial 404 recovery page (`src/app/not-found.tsx`)                                                                                                                                                                                                                                                                                                                                |

## 3. Content, Config & Search Contracts

- **Content SSOT**: Bilingual Markdown under `content/{topics,series,entries,pages}/` (`*.md` for Korean, `*.en.md` for English). Drafts (`draft: true`) are strictly refused from publication.
- **Build-Time Config SSOT**: Typed JSON under `config/site/`, `config/taxonomy/`, and `config/schemas/` validated during `prebuild` (`scripts/validate/validate-config-contracts.mjs`), accessed through build-time `src/lib/site-data.ts` and never bundled raw into client JS.
- **Sanitized Markdown Pipeline (`src/lib/content-loader.ts`)**: `remark-parse` + `remark-gfm` + `remark-math` -> `rehype-slug` -> dual-theme `shiki` -> `rehype-katex` -> `rehype-sanitize` with strict `https:/http:/mailto:` URL allowlist and Shiki-only inline style filter.
- **Strict Locale Isolation**:
  - Routes load only the active locale dictionary (`src/i18n/ko.ts` or `src/i18n/en.ts`).
  - `prebuild` emits strictly partitioned static files: `public/search-index.ko.json`, `public/search-index.en.json`, `public/rss.ko.xml`, `public/rss.en.xml`, `public/feed.xml`, `public/sitemap.xml`, `public/robots.txt`, and `public/.nojekyll`.
  - Client search (`src/lib/client-search.ts`) runs the engine of `@buenhyden/design-system/core/search` over the text in the index of one language. It lists every document that has all the words of the query, without Korean particles, in the default order of the engine. Only when there is none does it list similar results (initials, synonyms, spaces, typos, half of the words) under a line that names what it found instead. The window groups the results by kind and puts the group of the best result first, with its tab. Results are never cut, and no document of the other language appears.

## 4. Production SEO, AEO & Advertising Policy

- Every route generates canonical metadata (`metadataBase: https://buenhyden.github.io`) and emits `alternates.languages` (`ko` <-> `en` `hreflang`) **only** when the translated counterpart `.md` / `.en.md` exists on disk.
- Localized Open Graph / Twitter cards resolve from `entry.cover` -> topic light banner. A site picture is 16:9 and states its real size; a `cover` states none, because its size is not known here.
- JSON-LD (`BlogPosting` with AEO `abstract`/`keywords`, `CreativeWork`/`SoftwareSourceCode`, `Person`, `BreadcrumbList`) is serialized through `src/lib/safe-json-ld.ts` escaping `<` to `\u003c`.
- Consent-gated Google AdSense is the sole permitted advertising surface (`BlogEditorialAdSlot` in `src/components/EditorialAdSlot.tsx`), lazy-loaded via `IntersectionObserver` (`rootMargin: '250px'`) only when `NEXT_PUBLIC_ADSENSE_CLIENT_ID` is configured and the visitor has consented in the footer privacy dialog (`src/components/AdConsent.tsx`), and degrading gracefully to editorial series recommendations when unset, not consented or blocked (CLS container dimensions are specified in [DESIGN.md](DESIGN.md#6-visual-reader-postures-drp--cls-container-guards)).

## 5. Quality & Delivery Boundary

- CI and GitHub Pages builds install `@buenhyden/design-system` from GitHub Packages with the run's own read-only token and use zero repository secrets.
- `scripts/audit/verify-static-export.mjs` verifies `./out/` (`.nojekyll`, `404.html`, real image byte sizes, zero broken internal links, zero cross-locale leakage, matching `<html lang>`, zero business/dev artifacts) before artifact upload.
- Operational guides (design system consumption and web implementation pipeline), public-boundary/security/privacy rules, and deployment/smoke procedures are indexed in [docs/05.operations/README.md](docs/05.operations/README.md).
