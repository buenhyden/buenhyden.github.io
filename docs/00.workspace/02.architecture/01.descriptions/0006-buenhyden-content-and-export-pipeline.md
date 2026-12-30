---
title: "buenhyden.github.io Build-Time Content, Media, SEO, and Static Export Pipeline"
version: "1.1.0"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2026-12-30"
artifact_id: "WS-AD-0006"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# buenhyden.github.io Build-Time Content, Media, SEO, and Static Export Pipeline

## 문서 개요

### 목적과 독자

This description documents the persistent build-time data and static-export
pipeline of `buenhyden.github.io`: how authored bilingual Markdown under
`content/` and JSON SSOT under `config/` pass through media manifest
generation, schema validation, SEO/search index generation, sanitized Markdown
rendering, Next.js static export, postbuild locale-HTML patching, and
pre-deploy export auditing. It is written for maintainers, `architect`,
`backend-implementer`, `devops-engineer`, and publication reviewers.

### 책임과 적용 범위

This document owns the persistent implemented build-time pipeline across
`config/`, `content/` (read-only input), `public/`,
`scripts/{media,content,validate,audit}/`, and
`src/lib/{content-loader,site-data,seo,safe-json-ld}.ts`. Client UI routing and
design-system composition are owned by
[WS-AD-0005](0005-buenhyden-web-application.md); CI/CD workflow staging and
GitHub Pages deployment are owned by
[WS-AD-0004](0004-git-ci-and-release-delivery.md).

## 내용 계약

### 입력과 전제

- Published content arrives only through reviewed publication pull requests
  under `content/` (`entries/`, `topics/`, `series/`, `pages/`), post images
  under `public/images/content/`, and taxonomy files under `config/taxonomy/`.
- All configuration and content contracts are defined by JSON Schemas under
  `config/schemas/*.schema.json` and validated with Ajv before Next.js builds.
- The pipeline produces a self-contained static tree under `./out/` with zero
  runtime server and zero repository secrets during build.

### 본문과 규칙

#### 이해관계자와 관심사

| Stakeholder           | Primary Concerns                                                                                 | Pipeline Surface                                                                         |
| :-------------------- | :----------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| `backend-implementer` | Deterministic prebuild/postbuild fixed points, safe Markdown sanitization, clean backlink graphs | `scripts/{media,content,validate}/`, `src/lib/{content-loader,site-data,seo}.ts`         |
| Publication reviewers | Zero draft leakage, schema/tag conformance, strict KO/EN corpus and feed isolation               | `validate:config-contracts`, `validate:draft-guard:strict`, `validate:content-structure` |
| Security & boundary   | Sanitized HTML/JSON-LD, zero private paths or `hy-business.web` artifacts in `./out/`            | `rehype-sanitize`, `safe-json-ld.ts`, `validate:boundary`, `verify:export`               |
| `devops-engineer`     | Single-build reproducibility, export tree equivalence, zero broken links or zero-byte images     | `npm run build`, `verify:export`, `compare-export-trees.mjs`                             |

#### 제어 평면 및 시스템 경계

The build pipeline transforms read-only `content/` and `config/` inputs into
deterministic generated artifacts and a verified static `./out/` tree in one
ordered pass:

```mermaid
flowchart LR
  Inputs["Read-Only Inputs (content/** + config/{site,taxonomy,schemas}/ + public/images/)"] --> Prebuild["npm run prebuild"]
  Prebuild --> Media["1. build-content-media.mjs -> src/generated/{image,story}-manifest.json"]
  Media --> Contracts["2. validate-config-contracts.mjs (Ajv Schemas & Taxonomy)"]
  Contracts -->|Invalid Schema or Tag| FailPrebuild[Fail Build Before Next.js]
  Contracts --> Feeds["3. generate-static-seo-and-search.mjs -> public/{robots,sitemap,rss,feed,search-index}"]

  Feeds --> NextBuild["npm run build (next build --webpack + src/lib/content-loader.ts)"]
  NextBuild --> Postbuild["npm run postbuild (set-export-html-lang.mjs -> EN html lang=en)"]
  Postbuild --> OutDir["./out/ Static Export Tree"]

  OutDir --> Audit{"npm run verify:export (Links, Images, Locale Isolation, JSON-LD, Boundary)"}
  Audit -->|Any Violation| FailExport[Block CI / Pages Artifact Upload]
  Audit -->|Pass| VerifiedOut["Verified Static Export Ready for E2E or Pages Deploy"]
```

Diagram review note: syntax/source reviewed against `package.json`,
`scripts/media/build-content-media.mjs`,
`scripts/validate/validate-config-contracts.mjs`,
`scripts/content/generate-static-seo-and-search.mjs`,
`scripts/content/set-export-html-lang.mjs`, and
`scripts/audit/verify-static-export.mjs`.

Key boundaries:

- **Read-only content input**: Build and validation scripts never mutate
  `content/`. Generated outputs are written strictly to
  `src/generated/{image,story}-manifest.json`, `public/search-index.{ko,en}.json`,
  `public/{robots.txt,sitemap.xml,feed.xml,rss.ko.xml,rss.en.xml}`, and `./out/`.
- **Build-time sanitization**: Markdown is parsed via `gray-matter` and
  `unified`/`remark`/`rehype` (`remark-gfm`, `remark-math`, `@shikijs/rehype`,
  `rehype-katex`, `rehype-slug`) and filtered through `rehype-sanitize` with a
  strict `https:/http:/mailto:` protocol allowlist; JSON-LD is escaped by
  `src/lib/safe-json-ld.ts`.
- **Prebuild static feeds**: `robots.txt`, `sitemap.xml`, `rss.{ko,en}.xml`,
  `feed.xml`, and `search-index.{ko,en}.json` are emitted during `prebuild`
  into `public/` rather than Next.js `route.ts` handlers to avoid
  `trailingSlash: true` directory collisions in static export.

#### 구성 요소와 인터페이스

| Stage / Module                                                            | Inputs                                                         | Outputs / Guarantees                                                                                                                                                                               |
| :------------------------------------------------------------------------ | :------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config/site/*.config.json` & `config/taxonomy/*.json`                    | Operator & publication config                                  | Typed SSOT for site metadata, navigation, author links, 6 topics/facets, DRP profiles, tag registry                                                                                                |
| `config/schemas/*.schema.json` (10 schemas)                               | JSON Schema contracts                                          | Enforced by `scripts/validate/validate-config-contracts.mjs` (Ajv)                                                                                                                                 |
| `scripts/media/build-content-media.mjs`                                   | `public/images/**`, story image layers                         | Deterministic `src/generated/image-manifest.json` and `src/generated/story-manifest.json`                                                                                                          |
| `scripts/content/generate-static-seo-and-search.mjs`                      | `content/**`, `config/**`, `src/generated/image-manifest.json` | Locale-partitioned `public/search-index.{ko,en}.json`, `rss.{ko,en}.xml`, `feed.xml`, `sitemap.xml`, `robots.txt`                                                                                  |
| `src/lib/content-loader.ts` & `src/lib/site-data.ts`                      | `content/**`, `config/**`, generated manifests                 | Locale-partitioned entry/topic/series/profile bundles, DRP enforcement, Shiki + KaTeX sanitized HTML, bidirectional backlinks (`entries <-> projects <-> skills <-> experiences`)                  |
| `src/lib/seo.ts` & `src/lib/safe-json-ld.ts`                              | Locale bundles & `config/site/`                                | Canonical URLs, `hreflang` alternates, OpenGraph/Twitter metadata, XSS-safe JSON-LD                                                                                                                |
| `scripts/content/set-export-html-lang.mjs` (`postbuild`)                  | `./out/en/**/*.html`                                           | Rewrites `<html lang="ko">` to `<html lang="en">` on every exported English HTML document                                                                                                          |
| `scripts/validate/content/{validate-structure,validate-draft-guard}.mjs`  | `content/**`, `config/**`                                      | Structural completeness, bilingual pairing checks, and strict refusal of `draft: true`                                                                                                             |
| `scripts/validate/export/{validate-public-copy,compare-export-trees}.mjs` | `src/`, `config/`, `./out/`                                    | Public-copy leak guard and deterministic export-tree equivalence comparison                                                                                                                        |
| `scripts/audit/verify-static-export.mjs`                                  | `./out/`                                                       | Verifies `.nojekyll`, `404.html`, non-zero real image dimensions, zero broken internal links, KO/EN search/RSS isolation, JSON-LD safety, zero raw `mailto:` on About, zero business/dev artifacts |

##### Content Classification

<!-- DIAGRAM:START id="content-classification" type="tree"
mermaid:
flowchart TB
  entry["Entry<br/>content/entries/"] ==>|REQUIRED| topic["Topic<br/>one of six"]
  entry -.-> series["Series<br/>series, seriesPart"]
  entry -.-> tags["Tags<br/>tag-registry.json"]
  entry -.-> related["Related pages<br/>projects, skills, career"]
  topic ==> facet["Facet<br/>facet or techDomain"]
  topic ==> profile["Rendering profile<br/>default per topic"]
-->

![Classification tree: an entry has one required topic that opens its facet and rendering profile, and optional series, tags and related pages](../../assets/content-classification.svg)

<!-- DIAGRAM:END -->

Only the topic is required. It decides which facet values and rendering profiles
an entry may use; the rest is optional and drawn with dashed lines. A related page
links back to the entry, because the loader fills both directions.

#### 실행·수명주기 관점

1. **Prebuild (`npm run prebuild`)**: Runs `build:media` ->
   `validate:config-contracts` -> `generate:seo-search`. Invoked automatically
   once by `npm run build`; standalone runs refresh generated manifests and static
   feeds without running Next.js.
2. **Static compilation (`npm run build`)**: Runs `prebuild`, compiles static
   routes with `next build --webpack`, and runs `postbuild`
   (`set-export-html-lang.mjs`) to guarantee English routes export `<html lang="en">`.
3. **Export & contract verification**: `npm run verify:export` audits every
   HTML, image, feed, and JSON-LD block in `./out/`, while `test:contracts` and
   `test:integration` verify search/synonym indexing, DRP policy, Markdown
   sanitization, and boundary invariants.
4. **Release rebuild & deploy**: `pages-build-deploy.yml` executes one clean
   `npm run build` -> `npm run verify:export` -> SHA-256 artifact audit ->
   GitHub Pages deploy -> live `smoke_post_deploy`.

<!-- DIAGRAM:START id="content-delivery-pipeline" type="pipeline"
mermaid:
flowchart LR
  author["Publication PR<br/>posts, taxonomy, images"] ==> contracts["Content checks<br/>schema, drafts, structure"]
  author ==> browser["Browser tests<br/>light, dark, WCAG AA"]
  subgraph ci["ci.yml"]
    contracts & browser
  end
  contracts ==> merge["Operator merge<br/>into main"]
  browser ==> merge
  merge ==> prebuild["Prebuild<br/>images, schema, feeds"]
  prebuild ==> export["Static export<br/>next build, postbuild"]
  export ==> audit["Export audit<br/>verify:export, SHA-256"]
  audit ==> deploy["Pages deploy<br/>github-pages"]
  deploy ==> smoke["Live check<br/>routes, source SHA"]
  subgraph pages["pages-build-deploy.yml"]
    prebuild & export & audit & deploy & smoke
  end
-->

![Pipeline: a publication pull request passes the content checks and the browser tests, the operator merges it into main, and the production workflow builds, audits, deploys and checks the live site](../../assets/content-delivery-pipeline.svg)

<!-- DIAGRAM:END -->

The two checks run side by side in `ci.yml` and both must pass; the lower row is
`pages-build-deploy.yml` after the merge. The image step refuses a format other
than `.avif` or `.webp` and a file over the size budget. Site code takes the
`dev` branch first, as [WS-AD-0004](0004-git-ci-and-release-delivery.md) shows.

#### 품질 속성 및 제약

- **Deterministic fixed point**: Running `prebuild` or `build` twice on
  identical inputs yields byte-equivalent manifests, feeds, and export trees
  (checked via `compare-export-trees.mjs` when comparing two builds).
- **Strict fail-fast contracts**: Unregistered tags, invalid frontmatter,
  missing required taxonomy entries, or `draft: true` fail validation before
  static HTML generation or Pages upload.
- **Locale-isolated discovery**: Korean and English search indexes and RSS feeds
  are generated into separate files and verified by `verify:export` and
  `tests/contracts/site-search.contract.test.ts` so no cross-locale entries leak.
- **Public boundary enforcement**: `validate:boundary`,
  `validate:draft-guard:strict`, `validate:public-copy`, and `verify:export`
  enforce zero leakage of drafts, private paths, secrets, or separated
  `hy-business.web` roots.

## 적용과 확인

### 적용 방법

Use this description before modifying `config/schemas/`, `config/taxonomy/`,
`scripts/{media,content,validate,audit}/`, or `src/lib/{content-loader,site-data,seo,safe-json-ld}.ts`.
Operational step-by-step procedures live in
[GDE-0002](../../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md).

### 확인 기준

```bash
npm run validate:config-contracts
npm run validate:draft-guard:strict
npm run validate:content-structure
npm run test:contracts
npm run test:integration
npm run build
npm run verify:export
```

## 관계와 출처

### 관련 문서

- `requires`: [Workspace Purpose and Boundary Policy](../../01.project/0001-workspace.md) — owns root boundaries and publication PR allowed paths.
- `requires`: [Public Boundary, Security, and Privacy Policy](../../../05.operations/02.policies/0001-public-boundary-and-privacy-policy.md) — owns public-boundary and privacy constraints for exported output.
- `operates`: [Web Implementation and Content Pipeline Guide](../../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) — provides operational pipeline commands and content authoring workflow.
- `operates`: [Deploy Runbook](../../../05.operations/03.runbooks/0003-deploy.md) — owns Pages deployment and post-deploy verification steps.
- `related`: [buenhyden.github.io Web Application, Routing, and Design System Architecture](0005-buenhyden-web-application.md) — describes the App Router UI and design-system frontend consuming this pipeline.
- `related`: [Condensed GitFlow, Tiered CI, and Release Delivery Architecture](0004-git-ci-and-release-delivery.md) — situates build and export checks within CI tiers and Pages delivery.
- `related`: [Stage 02 Site Architecture](../../../02.architecture/README.md) — tracks in-flight product architecture views and product ADRs.

### 외부 근거

No external standard overrides this pipeline; contracts are enforced by
`config/schemas/*.schema.json`, `scripts/validate/`, and
`scripts/audit/verify-static-export.mjs`.
