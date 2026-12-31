---
title: "Entry and Retired Addresses"
version: "1.0.0"
type: "governance/workspace-architecture-decision"
status: "accepted"
owner: "architect"
updated: "2026-12-31"
artifact_id: "WS-ADR-0005"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator acceptance of WS-ADR-0005 (2026-12-31)"
---

# Entry and Retired Addresses

## 문서 개요

### 목적과 독자

This decision records why the address of an entry does not name its topic and why
a retired address returns 404. It is written for maintainers,
`frontend-implementer` and reviewers who add, rename or remove a route.

### 책임과 적용 범위

It covers the addresses of entries and of routes that no longer exist. The list of
current routes belongs to [PRODUCT.md](../../../../PRODUCT.md) and the
[web application description](../01.descriptions/0005-buenhyden-web-application.md).

## 내용 계약

### 입력과 전제

The site is a static export without a server, so a redirect is a page of its own.
`REQ-0006-IF-0002` names the retired routes, and `REQ-0006-FR-0011` asks for the
redirects of the old project addresses.

### 본문과 규칙

#### 현재 맥락과 결정 동인

Readers, feeds, the sitemap, the search index, canonical links and other sites all
hold entry addresses, so a published address is hard to change. Topics change:
an entry can move to another topic.

#### 검토한 대안

1. **Put the topic in the entry address.** Moving an entry to another topic would
   change its address. Rejected.
2. **Keep every old address with a redirect.** Each one needs a page and an entry
   in a registry that nobody maintains. Rejected.
3. **Address an entry by its slug alone and let retired addresses return 404
   (chosen).**

#### 선택된 결정과 이유

An entry lives at `/[locale]/entries/[slug]/`. Topics and tags are filters of
`/[locale]/archive/` and series are one of its views; none of them is part of the
address. A retired address shows the
ordinary `404.html`, without a redirect, an alias or a placeholder page.

One exception exists: `/[locale]/pages/about-projects/project-1..14/` lead to the
new project addresses. The redirect pages come from the `legacySlug` field of the
project pages and carry `noindex, follow`. The project schema requires the field,
and the prebuild check requires `project-1` to `project-14` in both languages.

#### 긍정적·부정적 영향 및 후속 조치

- An entry keeps its address when its topic changes.
- A link to a retired route stops working.
- A new project needs a `legacySlug` although it never had an old address.
- Another set of old addresses gets a redirect only by a change of its own that
  shows they are still in use.
- When `REQ-0006-FR-0011` drops the project redirects, the field, the schema, both
  checks and the route change together.

## 적용과 확인

### 적용 방법

Check a new route against this decision before adding it, and never bring a
retired route back as a redirect on the way.

### 확인 기준

`npm run validate:config-contracts` checks the fourteen old project addresses, and
`npm run verify:export` checks that two of the redirect pages and `404.html` are
in the export.

## 관계와 출처

### 관련 문서

- `requires`: [Web Application Architecture](../01.descriptions/0005-buenhyden-web-application.md) — describes the routes this decision binds.
- `requires`: [Editorial Notebook Product Requirements](../../../01.requirements/0006-full-blog-redesign-ia.md) — names the retired routes and the project redirects.

### 외부 근거

No external source; the decision rests on the implementation named above.
