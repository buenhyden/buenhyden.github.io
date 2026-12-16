---
title: "Business Site on Cloudflare Pages"
version: "1.1.0"
type: "sdlc/product-architecture-decision"
status: "accepted"
owner: "architect"
updated: "2026-12-16"
artifact_id: "PROD-ADR-0103"
adoption: "운영자 2026-12-14: 배치안 승인, 사업 사이트 분리 결정, buenhyden.pages.dev 사용, PR #1513 병합"
layer: "architecture"
scope:
  subject: "site"
  layer: "product"
---

# Business Site on Cloudflare Pages

## 문서 개요

### 목적과 독자

This record chooses where the author's business introduction and inquiry form live and how they are built and served. The operator and the site maintainers read it before amending `PRODUCT.md` and `DESIGN.md` and before implementing SPEC-0177.

### 책임과 적용 범위

It decides the site split, the hosting and the build shape only. Inquiry behaviour is SPEC-0177; the Worker runtime is PROD-ADR-0102; the blog's own origin is SPEC-0176.

## 내용 계약

### 입력과 전제

On 2026-12-14 the operator asked to introduce the business together with the blog and to connect an inquiry form to the backend, and required the business and blog pages to share design principles and structure. The operator then asked: "사업 관련 영역과 블로그 관련 영역을 구분하여 배치하고 통일한 디자인을 반영하고 싶다." and approved the separated layout with "배치안 승인". One minute later the operator decided: "Cloudflare는 사업 영역 페이지로 하고, https://buenhyden.github.io/은 개인 블로그로 이원화한다. 그리고, 디자인 원칙과 디자인 스타일은 통일한다." Asked whether the business site uses the existing `buenhyden.pages.dev` or a new address, the operator answered "buenhyden.pages.dev 사용".

At that time the Cloudflare Pages project `buenhyden` (`buenhyden.pages.dev`, Direct Upload) received a mirror of the blog from the public deploy repository's `cloudflare-pages-deploy.yml`, and the site configuration (`config/_default/config.toml`, then under `site/` in the private source repository) named `https://buenhyden.pages.dev/` as the blog's base URL (SPEC-0176).

### 본문과 규칙

#### 개발 맥락과 제약

The site is a static export with Korean and English route parity. Configuration layers are chosen by environment (`development`, `production`) in `site-config-loader.ts`. The header, footer, tokens, typography and the `about-reader` prose family are shared components. The contact form from SPEC-0178 already renders on About when the API is configured, and the Worker's `ALLOWED_ORIGINS` already lists both hosts.

#### 검토한 기술 대안

Placement:

| Alternative                                     | Effect on contracts                                         | Outcome                                                  |
| ----------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------- |
| A. `/about/services/` descendant + About module | Narrow amendment of `PRODUCT.md` and `DESIGN.md` About      | Superseded: the business stays inside the author's page  |
| B. `/services/` section and navigation group    | New route family and grouped header on the blog             | Superseded by the operator's decision to split the sites |
| C. Services block inside About landing only     | Smallest amendment                                          | Rejected: the offer has no linkable page                 |
| D. Separate business site on Cloudflare Pages   | Two sites under one contract; one cross link in each header | Chosen                                                   |

Build shape for D:

| Alternative                                                    | Effort                                                     | Risk                                                        |
| -------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------- |
| D1. Same blog app with a `business` site profile               | Site profile in the config loader, second build and deploy | Low for design drift: every component and token is shared   |
| D2. Separate app in the repository with a shared token package | New app, duplicated shell components                       | Blog build untouched, but the two shells drift over time    |
| D3. Pages served by the `blog-api` Worker                      | Separate rendering path outside Next.js                    | A Worker failure takes the business pages down with the API |

#### 선택과 근거

Choose D with D1. D gives the operator two sites with separate addresses and purposes, as decided, while one `DESIGN.md` and one set of components keep the design principles and style identical. D1 is the only build shape that shares the shell by construction rather than by discipline. The business site reuses the Pages project `buenhyden` that the operator chose; the blog's mirror to it stops first, and the blog's canonical origin returns to `https://buenhyden.github.io/` under the address work outside this record. The Worker already allows both origins, so the inquiry form needs no new origin.

##### Authority and Effect

Accepted. The operator approved the separated layout with "배치안 승인" and chose the site split and the address in the decisions quoted above on 2026-12-14. The record entered the private source repository as `proposed` with pull request #1513, which replaced #1508, and moves to `accepted` after the operator merged #1513 on 2026-12-14. The `PRODUCT.md` and `DESIGN.md` amendment took effect with that merge.

#### 운영 영향 및 이관 대상

The Pages project `buenhyden` changes purpose from blog mirror to business site. The first business deploy waits until the mirror workflow is stopped. The decision's meaning moves to `PRODUCT.md` §1, §2, §5 and `DESIGN.md` §4 and §5 when SPEC-0177 closes, and this record is then retired.

## 적용과 확인

### 적용 방법

Amend `PRODUCT.md` and `DESIGN.md` as SPEC-0177 WU-0001 describes, then implement WU-0002 (site profile, business routes, cross links and deploy workflow).

### 확인 기준

Document-profile, language and index-parity checks pass; the operator's approval is recorded in SPEC-0177-TSK-0001.

## 관계와 출처

### 관련 문서

- implements: SPEC-0177 (Stage 03).
- relates: PROD-ADR-0102 (Stage 02); SPEC-0176 (Stage 03).

### 외부 근거

No external source; the choice rests on PRODUCT.md, DESIGN.md, the site configuration and the operator's decisions.
