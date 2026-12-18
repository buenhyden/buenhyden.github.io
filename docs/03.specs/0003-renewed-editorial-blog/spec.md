---
title: "Renewed Standalone Bilingual Editorial Blog"
version: "1.1.0"
type: "sdlc/spec"
status: "approved"
owner: "architect"
updated: "2026-12-19"
artifact_id: "SPEC-0003"
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Owner requested renewal and governance alignment of the standalone bilingual blog in buenhyden.github.io on 2026-12-18."
---

# Renewed Standalone Bilingual Editorial Blog

## 문서 개요

### 목적과 독자

This Spec defines the observable behavior contract and acceptance criteria for
the renewed standalone bilingual editorial blog delivered at
`https://buenhyden.github.io/` from this repository alone. It is written for
the repository owner and the `architect`, `frontend-implementer`,
`backend-implementer`, `qa-engineer`, `seo-aeo-strategist`, and
`devops-engineer` Roles that verify, maintain, and operate the site.

### 책임과 적용 범위

This Spec owns the end-to-end contract of the renewed Next.js App Router static
export (`output: 'export'` -> `./out`, `trailingSlash: true`): content and
config schema contracts, sanitized bilingual Markdown loading, partitioned
static search and SEO feeds, vendored `@buenhyden/design-system` UI routes,
3-plane 2.5D spatial parallax and contrast hygiene, CLS-safe AdSense fallback,
and self-contained GitHub Pages delivery. It does not govern the separated
private business repository (`hy-business.web`) or private writing workflows.

## 내용 계약

### 입력과 전제

- Upstream product requirements are owned by
  [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md), architecture
  and rendering/provenance decisions by `PROD-AD-0006`, `PROD-ADR-0081`, and
  `PROD-ADR-0067` (indexed in [Stage 02](../../02.architecture/README.md)),
  and deployment operations by
  [RUN-0003](../../05.operations/03.runbooks/0003-deploy.md).
- Visual and product boundaries are owned by [DESIGN.md](../../../DESIGN.md) and
  [PRODUCT.md](../../../PRODUCT.md).
- The business site (`business-content/`, `config/business/`, `api/`,
  `business-site-deploy.yml`) was separated into `hy-business.web` (replacing
  retired SPEC-0001).

### 본문과 규칙

#### Overview

Persistence: flow-forward-with-history. Promote durable meaning to its current
owner before closeout; then record the package in the Retired Package History
and delete its body rather than treating execution evidence as a permanent policy.

##### Goal

Deliver a self-contained, bilingual (`ko` / `en`) personal editorial archive on
GitHub Pages consuming `"@buenhyden/design-system": "file:./vendor/design-system"`
with zero repository secrets, deterministic `prebuild` contract validation,
strictly partitioned static search and RSS feeds, and verified multi-viewport
accessibility and static export integrity.

##### Consumers

- Public readers on desktop (`1440x900`, `1366x768`), tablet (`768px`), and
  mobile (`375px` / `390px`) in Daylight (`light`) and Midnight (`dark`) modes.
- Search engines and AI answer engines consuming canonical HTML, counterpart-only
  `hreflang`, localized `1200x630` Open Graph cards, escaped JSON-LD,
  `sitemap.xml`, `robots.txt`, and `rss.{ko,en}.xml`.
- Automated quality gates: `npm run prebuild`, `npm run build`,
  `npm run verify:export`, `npm run test:contracts`, `npm run test:unit`,
  `npm run test:e2e`, `npm run test:workflows`, and `npm run validate:boundary`.

#### Scope

##### In Scope

- Content SSOT under `content/{topics,series,entries,pages}` (`*.md` for `ko`,
  `*.en.md` for `en`) and build-time config SSOT under
  `config/{site,taxonomy,schemas,templates}` validated during `prebuild`.
- Lightweight `.avif` / `.webp` media derivatives under `public/images/`
  indexed into `src/generated/image-manifest.json` by
  `scripts/media/build-content-media.mjs`.
- Sanitized bilingual Markdown loader (`src/lib/content-loader.ts`) with
  `TOPIC_PROFILE_POLICY` (`DRP`) enforcement, dual-theme Shiki highlighting,
  `rehype-sanitize` + `https:/http:/mailto:` URL allowlist, and bidirectional
  backlinks (`entries <-> projects <-> skills <-> experiences`).
- Static App Router routes under `src/app/` (`/`, `/[locale]/`,
  `/[locale]/archive/`, `/[locale]/entries/[slug]/`,
  `/[locale]/pages/about/`, `/[locale]/pages/about/experiences/`,
  `/[locale]/pages/projects/`, `/[locale]/pages/projects/[slug]/`,
  `/[locale]/pages/about-projects/[legacySlug]/`, `/[locale]/pages/skills/`,
  `/[locale]/pages/skills/[slug]/`, `/[locale]/privacy/`, and `not-found.tsx`).
- 3-plane 2.5D hero parallax CSS (`src/app/globals.css`), Topic Portal image
  and dark-mode synchronization, `color-scheme` metadata, single-line CTA, and
  accessible `CommandPaletteModal` search input labeling.
- Pure static SEO/search outputs (`public/{search-index.{ko,en}.json,rss.{ko,en}.xml,feed.xml,sitemap.xml,robots.txt,.nojekyll}`),
  CLS-safe `<BlogEditorialAdSlot />`, static export audit
  (`scripts/audit/verify-static-export.mjs`), and self-contained GitHub Actions
  workflows (`.github/workflows/{ci,pages-build-deploy}.yml`).

##### Out of Scope

- Any modification to the separated `hy-business.web` repository or Cloudflare
  Worker/D1 API operations.
- Authoring new blog posts outside publication pull requests.
- Private writing workspace automation or unapproved remote releases.

#### Behavior Contract

##### Inputs and Outputs

- **Inputs**: Published bilingual Markdown files under `content/`, typed JSON
  contracts under `config/{site,taxonomy,schemas}/`, optimized `.avif`/`.webp`
  assets under `public/images/`, and vendored `@buenhyden/design-system` under
  `vendor/design-system/`.
- **Build Outputs**: Deterministic static export in `./out/` containing
  `.nojekyll`, `404.html`, canonical HTML routes with `trailingSlash: true`,
  `rss.ko.xml`, `rss.en.xml`, `feed.xml`, `sitemap.xml`, `robots.txt`, and
  strictly locale-partitioned `search-index.ko.json` and `search-index.en.json`.
- **Invariants**:
  - Every route loads only its active locale dictionary (`ko` or `en`).
  - `alternates.languages` (`hreflang`) is emitted only when the translated
    counterpart file exists on disk.
  - All JSON-LD payloads escape `<` to `\u003c` via `serializeSafeJsonLd`.
  - Static About HTML never exposes raw `mailto:` or plaintext author email
    addresses (interactive assembly only).
  - Weighted search ranks `Title×5 > Tags×4 > Headings×2.5 > Summary×1.5` with
    Korean particle stripping and multi-token AND semantics.

##### Failure Behavior

- Any schema violation in `config/` or `content/` fails `prebuild`
  (`scripts/validate/validate-config-contracts.mjs`).
- Any `draft: true` file under `content/` fails `npm run validate:draft-guard:strict`.
- Any broken internal link, zero-byte/missing image, unescaped `<` in JSON-LD,
  raw `mailto:` in About HTML, cross-locale search/RSS leakage, symlink, or
  business/dev artifact fails `npm run verify:export` (`scripts/audit/verify-static-export.mjs`).
- Any workflow secret reference, `NODE_AUTH_TOKEN`, unpinned action, or widened
  job permission fails `npm run test:workflows`.
- When `NEXT_PUBLIC_ADSENSE_CLIENT_ID` is unset or blocked, `<BlogEditorialAdSlot />`
  renders the editorial series fallback inside its reserved `min-height` box
  with zero CLS.

#### Acceptance Criteria

##### Criteria

| Criterion         | Outcome                                                                                                                                                                                                                                                                                                                                                                                                                           | Required |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| SPEC-0003-AC-0001 | Build-time config JSON and all bilingual Markdown frontmatter validate against `config/schemas/*.schema.json`, every tag is registered in `config/taxonomy/tag-registry.json`, and zero drafts exist under `content/`.                                                                                                                                                                                                            | yes      |
| SPEC-0003-AC-0002 | Sanitized Markdown pipeline strips XSS scripts/handlers/unsafe protocols, escapes JSON-LD `<` to `\u003c`, enforces `TOPIC_PROFILE_POLICY` (`DRP`) fallbacks, and computes contextual `?from=all` vs `?from=<topic>` streams and weighted Korean/English search with zero cross-locale leakage.                                                                                                                                   | yes      |
| SPEC-0003-AC-0003 | Self-contained `prebuild` and `next build --webpack` emit `./out/` with `.nojekyll`, `404.html`, pure static `rss.{ko,en}.xml`, `feed.xml`, `sitemap.xml`, `robots.txt`, `search-index.{ko,en}.json`, zero broken links/images, and zero raw email/business/dev leaks.                                                                                                                                                            | yes      |
| SPEC-0003-AC-0004 | Live multi-viewport rendering (`375px`, `768px`, `1440px`) confirms active 3-plane 2.5D hero parallax (`parallax-motion.css`), loaded `MaruBuri`/`Pretendard` web fonts, single `<main>` landmark, single `<meta name="color-scheme">`, 6 Topic Portal images switching across light/dark without mobile clipping, single-line CTA, accessible search input `aria-label`, legacy project redirects, and zero horizontal overflow. | yes      |
| SPEC-0003-AC-0005 | Self-contained CI and Pages workflows use vendored `vendor/design-system` with zero secrets, pinned official action SHAs, least-privilege permissions, and pass `.github/scripts/validate-pages-workflow.test.mjs` and `validate-pages-workflow.mjs`.                                                                                                                                                                             | yes      |
| SPEC-0003-AC-0006 | Repository governance documents, scripts, tests, agent bindings, `DESIGN.md`, `PRODUCT.md`, and root files align with the current implementation without modifying `src/`, `content/`, `public/`, or `vendor/`, and pass all Stage 99 and boundary validators.                                                                                                                                                                    | yes      |

##### Verification Strategy

| Check ID           | Guarantee                                                                                                                                                                                                                                                                                                                            | Input                                                | Trust Boundary            | Required When                            | Evidence                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- | ------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| SPEC-0003-CHK-0001 | Config JSON, Markdown frontmatter, tag registry, `DRP` fallbacks, draft guard, and public boundary rules hold with zero violations.                                                                                                                                                                                                  | Repository `config/`, `content/`, `src/`             | Local / CI sandbox        | Every content, config, or code change    | `npm run test:contracts`, `npm run validate:draft-guard:strict`, `npm run validate:boundary` exit `0`                     |
| SPEC-0003-CHK-0002 | Weighted search, particle stripping, strict locale isolation, `rehype-sanitize` XSS blocking, safe JSON-LD, contextual streams, and CLS-safe AdSense fallback behave as specified.                                                                                                                                                   | `src/lib/*`, `src/components/EditorialAdSlot.tsx`    | Local / CI sandbox        | Every code or test change                | `npm run test:unit`, `npm run typecheck`, `npm run lint` exit `0`                                                         |
| SPEC-0003-CHK-0003 | Static export `./out/` compiles cleanly and contains valid `.nojekyll`, `404.html`, pure static feeds/search indexes, real non-zero images, valid internal links, escaped JSON-LD, and zero forbidden artifacts.                                                                                                                     | Full repository working tree                         | Local / CI sandbox        | Every build or publication change        | `npm run prebuild`, `npm run build`, `npm run verify:export` exit `0`                                                     |
| SPEC-0003-CHK-0004 | Exported `./out/` renders cleanly across `375px`, `768px`, and `1440px` with single `<main>`, single `color-scheme` meta, `MaruBuri`/`Pretendard` font links, working 3-plane parallax, non-clipping mobile Topic Portal carousel, redirects, anti-harvesting About, search input `aria-label`, and zero console errors or overflow. | Exported `./out/` served on `127.0.0.1`              | Local / CI browser runner | Every UI, route, or export change        | `npm run test:e2e` exit `0`                                                                                               |
| SPEC-0003-CHK-0005 | Pages deploy and PR CI workflows enforce secret-free vendored builds, full-SHA action pins, `./out` upload, and post-deploy smoke checks.                                                                                                                                                                                            | `.github/workflows/*.yml`, `.github/scripts/*`       | Local / CI sandbox        | Every workflow or build script change    | `npm run test:workflows` exit `0`                                                                                         |
| SPEC-0003-CHK-0006 | Stage 99 profiles, index parity across all stages, package coherence, and cross-links pass with zero findings.                                                                                                                                                                                                                       | `docs/`, `.agents/`, `scripts/`, `tests/`, root docs | Local / CI sandbox        | Every governance or documentation change | `npm run validate:docs`, index-parity scripts, `audit-package-coherence.mjs --check`, `validate-cross-links.mjs` exit `0` |

## 적용과 확인

### 적용 방법

구현과 검증은 상위 [SPEC-0003-PLAN-0001](plan.md)의 작업 단위 순서를 따라 수행하며, 실제 실행 기록과 증적은 소유 Task인 [SPEC-0003-TSK-0001](01.tasks/tsk-0001-renewed-editorial-blog.md)에 기록한다.

### 확인 기준

위 `Criteria` 표의 모든 필수 기준(`SPEC-0003-AC-0001`~`SPEC-0003-AC-0006`)이 해당 검증 명령의 종료 코드 `0` 증적으로 뒷받침되고, 내구 문서 승격과 운영자 병합이 완료되면 패키지를 닫는다.

## 관계와 출처

### 관련 문서

- requires: [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) — 공개 블로그 정보구조, 이중 언어, SEO/AEO, AdSense, 정적 배포 요구사항
- designs: `PROD-AD-0006`, `PROD-ADR-0081`, `PROD-ADR-0067` ([Stage 02 아키텍처](../../02.architecture/README.md)) — 리뉴얼된 Next.js 정적 아키텍처, 정적 라우트·정제·검색 격리 및 자급자족 Pages 배포 검증 결정
- operates: [GDE-0001](../../05.operations/01.guides/0001-design-system-usage.md) — 벤더링 `@buenhyden/design-system` 스타일·웹폰트·테마·프리미티브 활용 및 갱신 가이드
- operates: [RUN-0003](../../05.operations/03.runbooks/0003-deploy.md) — GitHub Pages 빌드·감사·배포 Runbook
- defines: [DESIGN.md](../../../DESIGN.md) — 35mm 시각·타이포그래피·패럴랙스 계약
- defines: [PRODUCT.md](../../../PRODUCT.md) — 공개 블로그 제품 범위 및 라우트 계약
- implements: [SPEC-0003-PLAN-0001](plan.md) — 구현·검증·문서 승격 계획

### 외부 근거

- 외부 근거 없음: 모든 동작 계약과 검증 기준은 이 저장소의 실제 코드, 테스트, Stage 99 문서 계약을 원천으로 한다.
