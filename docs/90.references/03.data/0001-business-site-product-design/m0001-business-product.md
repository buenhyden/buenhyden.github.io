---
title: "Business site product rules"
version: "0.2.0"
type: "reference/data"
status: "draft"
owner: "doc-governor"
updated: "2026-12-15"
artifact_id: "DATA-0001-m0001"
layer: "references"
scope:
  subject: "site"
  layer: "product"
---

# Business site product rules

## 문서 개요

### 목적과 독자

Records the business site's product rules while the business site lives in this
repository, so that a business-site change can be checked against them and the
business site's own repository can take them as its `PRODUCT.md`. Readers are
the maintainers and agents who change or move the business site.

### 책임과 적용 범위

Owns the business-site product text and how it was taken. The blog's product
rules, and the shared rules the business site also follows (voice, reading
jobs, accessibility, Korean and English), stay in `PRODUCT.md`. This record
grants no approval and changes no product intent.

## 내용 계약

### 입력과 전제

Input is the business-site passages of the private writing repository's
`PRODUCT.md`, taken on 2026-12-15. No permission beyond reading is needed.

### 본문과 규칙

#### Purpose

##### Consumers

SPEC-0001 uses this record as the business site's product rules while it moves
the site to its own repository, and as the starting text of that repository's
`PRODUCT.md`.

##### Boundaries

The unit is one rule passage. Only passages that name the business site, its
routes, its inquiry form, its deployment or its acceptance are included.

#### Provenance

##### Collection

Manual capture from the private writing repository's `PRODUCT.md` (sections 1,
2, 5, 9 and 10, in effect since 2026-12-14). The wording is kept, with these
changes: source paths are rewritten to this repository's layout
(`business-content/**`, `config/business/`, the repository root as the site
source), the deploy is described as it runs here, and the amendment history of
the source repository is left out.

##### Versions and Dates

Captured on 2026-12-15. Refresh this record when a business-site rule changes
before the move. After the move the business site's own repository owns these
rules and this record is retired.

#### Interpretation

##### Schema and Units

| Field                      | Type            | Unit         | Meaning                                                     | Limits            |
| -------------------------- | --------------- | ------------ | ----------------------------------------------------------- | ----------------- |
| Positioning                | prose           | paragraph    | What the business site states and how it ends               | Source section 1  |
| Production source          | prose           | paragraph    | Build profile, page root and Pages project                  | Source section 2  |
| Routes                     | table and prose | route family | Business routes and the header cross links                  | Source section 5  |
| Acceptance                 | prose           | sentence     | Which acceptance rows judge the business export             | Source section 9  |
| Non-goals and prohibitions | prose           | list item    | The inquiry form's limits and the prohibited sales patterns | Source section 10 |

**Positioning:**

> The business site at `https://buenhyden.pages.dev/` states who the author's
> professional work serves, what is offered and how an engagement starts, links
> to selected work on the blog as evidence, and ends in a single inquiry form
> when the optional engagement API is configured, or a mail link when it is not.
> It uses the same voice, shell, tokens and readers as the blog (`DESIGN.md`),
> and its header links once to the blog.

**Production source:**

> The business site is a second static export of this repository's site source,
> built with the `business` site profile (`SITE_PROFILE=business`,
> `npm run build:business`, output `out-business/`) from `business-content/**`
> and `config/business/`, and deployed to the Cloudflare Pages project
> `buenhyden` by the manual `business-site-deploy.yml` workflow from `main`.

**Business site routes:**

> The business site has these routes in Korean and English:
>
> | Route family                                  | Product role                                                                                                                                                                                                                                               |
> | :-------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | `/`, `/en/`                                   | Business cover: the author's professional offer in the About voice (who it serves, the offers, how an engagement starts, evidence links to project details on the blog), ending in one inquiry form with a privacy notice, or a mail link without the API. |
> | `/<offer-slug>/` and available `/en/` details | Offer detail: one offer in the same reader, returning to the cover.                                                                                                                                                                                        |
> | `/privacy/`, `/en/privacy/`                   | Privacy notice: purpose, items, retention, processors and the deletion route for inquiries.                                                                                                                                                                |
> | 404                                           | Recovery surface: returns to the business cover and to the blog.                                                                                                                                                                                           |
>
> The business site has no landing-page composition, pricing table, testimonial
> or client-logo wall, and no search, taxonomy or article corpus of its own. Its
> header lists the offers and the inquiry section, then one link back to the
> blog. The cross link uses no button style, badge or accent.

**Acceptance:**

> The business site is judged on its own exported Cloudflare Pages artifact by
> the Canonical routing, Language, Theme, Responsive behavior, Accessibility,
> Resilience and Visual integrity rows of `PRODUCT.md` section 9, read for its
> own routes.

**Non-goal:**

> Signup or conversion funnels, newsletter pop-ups, and promotional campaigns.
> The single inquiry form on the business site is not a funnel: it sends one
> message with a privacy notice and consent, and nothing follows the reader
> across pages or sites.

**Prohibited product pattern:**

> Marketing hero copy, promotional calls to action, or metric cards. The
> business site's one invitation to send an inquiry is the only allowed contact
> prompt; pricing tables, testimonial or client-logo walls, urgency or discount
> language stay prohibited.

**Advertising:**

> The business site carries no advertising. The consented Google AdSense that
> the blog may load is not part of the business build; its configuration keeps
> ads turned off (`config/business/params.toml`, `[ads] enabled = false`).

##### Limits

The passages are adapted, not byte-identical: paths and the deploy description
were changed as listed under Collection. The source also had the blog's header
end with one link to the business site; this repository's `PRODUCT.md` states
that the blog's header carries no link to another site, so that half of the
cross-link rule is not in effect here and is left out. Only the business site's
own link to the blog is recorded. Section numbers refer to this repository's
`PRODUCT.md`, whose section 9 rows the acceptance passage names. The source
repository is private, so the passages cannot be compared with it from here.

## 적용과 확인

### 적용 방법

Read this record before changing a business page or its configuration, and when
writing the business site's own `PRODUCT.md` under SPEC-0001.

### 확인 기준

Profile validity is checked with
`node scripts/validation/validate-document-profiles.mjs --check`; that check
proves form, not content.

## 관계와 출처

### 관련 문서

- structural: [data pack](README.md) — the pack this member belongs to.
- relates: [Spec index](../../../03.specs/README.md) — SPEC-0001 moves the business site into its own repository with these rules.

### 외부 근거

No external source. The passages come from the private writing repository's
`PRODUCT.md`.
