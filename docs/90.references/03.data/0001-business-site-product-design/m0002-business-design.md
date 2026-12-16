---
title: "Business site design rules"
version: "0.1.0"
type: "reference/data"
status: "draft"
owner: "doc-governor"
updated: "2026-12-15"
artifact_id: "DATA-0001-m0002"
layer: "references"
scope:
  subject: "site"
  layer: "product"
---

# Business site design rules

## 문서 개요

### 목적과 독자

Records the business site's design rules while the business site lives in this
repository, so that a business-site change can be checked against them and the
business site's own repository can take them as its `DESIGN.md`. Readers are
the maintainers and agents who change or move the business site.

### 책임과 적용 범위

Owns the business-site design text and how it was taken. The shared tokens,
typography, shell, states, responsive and accessibility contracts that the
business site also follows stay in `DESIGN.md`. This record grants no approval.

## 내용 계약

### 입력과 전제

Input is the business-site passages of the private writing repository's
`DESIGN.md`, taken on 2026-12-15. No permission beyond reading is needed.

### 본문과 규칙

#### Purpose

##### Consumers

SPEC-0001 uses this record as the business site's design rules while it moves
the site to its own repository, and as the starting text of that repository's
`DESIGN.md`.

##### Boundaries

The unit is one rule passage. Only passages that name the business site, its
header, colophon, page family, inquiry form or its allowed contact prompt are
included.

#### Provenance

##### Collection

Manual capture from the private writing repository's `DESIGN.md` (sections 4, 5
and 12, in effect since 2026-12-14). The wording is kept, except that sentences
about the blog's own header are left out and the source's revision history is
not copied.

##### Versions and Dates

Captured on 2026-12-15. Refresh this record when a business-site rule changes
before the move. After the move the business site's own repository owns these
rules and this record is retired.

#### Interpretation

##### Schema and Units

| Field                     | Type      | Unit      | Meaning                                                | Limits                 |
| ------------------------- | --------- | --------- | ------------------------------------------------------ | ---------------------- |
| Global shell              | prose     | paragraph | Business header identity, cross-site link and colophon | Source section 4       |
| Page family               | table row | family    | The business site's surfaces and character             | Source section 5 table |
| Business site composition | prose     | paragraph | Reader composition, inquiry form and excluded patterns | Source section 5       |
| Visual prohibition        | prose     | list item | The single allowed contact prompt                      | Source section 12      |

**Global shell:**

> The business site uses the blog's chassis. Its header ends with one plain link
> to the blog after a single hairline in the `--border` color; the link uses the
> primary navigation's type, color and underline, with no button style, badge,
> icon tile or accent. The business site's header keeps the author's name as its
> identity with a short business label beside it, and its primary navigation
> names the offers and the inquiry section. The business site's colophon adds
> its privacy notice link and the mail link.

**Page family row:**

<!-- prettier-ignore -->
> | Family                     | Surfaces                                                | Character                                                                                                  |
> | :------------------------- | :------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------- |
> | Business site              | Business cover, offer details, privacy and 404          | The About reader composition on the same chassis; one inquiry form or mail link at the end of the cover    |

**Business site composition:**

> The business site follows the Projects and About readers without a separate
> theme: the same tokens, type scale, `layout-reading-column` measure,
> breadcrumb and parent return. Its body is authored prose with plain section
> headings and at most plain lists; project evidence is ordinary links to project
> details on the blog. The cover ends with one inquiry form when `[engagement]`
> is configured, otherwise with the author's mail link. The form uses the shared
> field, focus, error and status contracts of the About contact form and shows
> its privacy notice and consent above the submit control. No hero, pricing
> table, comparison grid, testimonial, client logo, metric card, sticky contact
> bar or repeated call to contact appears.

**Visual prohibition:**

> SaaS landing-page composition, marketing hero language, conversion funnels,
> and promotional calls to action; the business site's single closing inquiry
> form is the only contact prompt the business site composition allows.

##### Limits

The passages are adapted, not byte-identical: blog-header sentences and source
history were left out. The source also had the blog's header end with a link to
the business site; this repository's `DESIGN.md` states that the blog's header
carries no link to another site, so only the business site's own link to the
blog is recorded. The engagement API (`api/`, the `blog-api` Worker) and its
`[engagement]` setting are shared with the blog and are described in
`DESIGN.md` section 13. The source repository is private, so the passages
cannot be compared with it from here.

## 적용과 확인

### 적용 방법

Read this record before changing a business page's composition, header or
form, and when writing the business site's own `DESIGN.md` under SPEC-0001.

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
`DESIGN.md`.
