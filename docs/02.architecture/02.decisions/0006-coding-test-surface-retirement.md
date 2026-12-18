---
title: "Coding Test Surface Retirement"
version: "1.5.0"
type: "sdlc/product-architecture-decision"
status: "accepted"
owner: "architect"
updated: "2026-12-18"
artifact_id: "PROD-ADR-0006"
adoption: "accepted in the source repository as ADR-0006 (1.3.6); moved here as PROD-ADR-0006 under SPEC-0002 (operator 2026-12-16: 'approve options (1) to (3)')"
layer: "architecture"
scope:
  subject: "site"
  layer: "product"
---

# Coding Test Surface Retirement

## 문서 개요

### 목적과 독자

This record states why the separate Coding Test surface was retired and where its documents went. Maintainers and reviewers who change the Blog and TIL boundaries, routes or their tests read it.

### 책임과 적용 범위

This decision covers the retired `content/Coding Test` tree and every surface
that served it as a separate root. It affects the moved Blog and TIL documents,
the content profiles, the private writing workspace's contracts, producers,
routing configuration, Web routes, navigation, search, sitemap, validators,
tests and generated owners. It keeps `coding-test` as a Blog/TIL category.

## 내용 계약

### 입력과 전제

ADR-0002 keeps public-content taxonomy stable and requires a successor decision
before changing a public content boundary. The retired `content/Coding Test`
tree duplicated Blog and TIL semantics: its substantive strategy pair belongs
to Blog, its binary-search learning record belongs to TIL, and its remaining
year/month files were navigation-only scaffolds.

### 본문과 규칙

#### 개발 맥락과 제약

A fourth storage root, public target, runtime section, and authoring stack
added no distinct capability.

The retirement must cross content, the private writing workspace's contracts,
producers, configuration, Web routes, tests, and generated owners. A partial
change would leave an accepted producer or route pointing at a removed root.
Old URLs are not compatibility assets: the approved behavior is the site's
ordinary 404 response without a redirect, alias, hub, or stub.

#### 검토한 기술 대안

Four alternatives were considered beside the chosen retirement: retain Coding
Test as a fourth public surface, redirect old URLs to the new Blog/TIL paths,
move all three substantive documents to TIL, and move solutions into
`content/posts`.

| Option                                        | Benefit                                                                                                                                                                                                        | Cost and Risk                                                                                                                                                                                           | Reason                                                                                                                                                                                                                                                                                              |
| :-------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| the chosen retirement (chosen)                | Storage, authoring, validation, and runtime boundaries align with the surviving Blog/TIL semantic profiles; the `coding-test` category remains available for discovery without owning a route or content type. | Old URLs immediately become unavailable and receive no compatibility response; restoring a distinct Coding Test surface would require a new successor decision and a complete content/runtime contract. | The retired tree duplicated Blog and TIL semantics, and a fourth storage root, public target, runtime section, and authoring stack added no distinct capability; "best satisfies the documented constraints while preserving explicit ownership, verification, and a safe successor-decision path." |
| retain Coding Test as a fourth public surface | Avoids a cross-layer migration.                                                                                                                                                                                | Duplicates Blog/TIL semantics and perpetuates a separate profile, producer, and runtime solely for three substantive documents.                                                                         | Not chosen because it duplicates Blog/TIL semantics and perpetuates a separate profile, producer, and runtime solely for three substantive documents.                                                                                                                                               |
| redirect old URLs to the new Blog/TIL paths   | Preserves inbound navigation.                                                                                                                                                                                  | Not stated in this ADR.                                                                                                                                                                                 | Not chosen: the approved boundary is immediate retirement, and static export must not add aliases or compatibility behavior.                                                                                                                                                                        |
| move all three substantive documents to TIL   | Uses one destination profile.                                                                                                                                                                                  | Not stated in this ADR.                                                                                                                                                                                 | Not chosen: the localized preparation strategy is long-form guidance, while the binary-search solution is a concise learning record.                                                                                                                                                                |
| move solutions into `content/posts`           | Could connect solutions directly to the 14 Pillars tree.                                                                                                                                                       | Not stated in this ADR.                                                                                                                                                                                 | Not chosen: `content/posts` is ZK-derived evergreen topic content, not a solution-record fallback.                                                                                                                                                                                                  |

Trade-offs:

| Alternative                                   | Benefit                                                  | Reason Not Chosen                                                                                                               |
| :-------------------------------------------- | :------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| Retain Coding Test as a fourth public surface | Avoids a cross-layer migration.                          | Duplicates Blog/TIL semantics and perpetuates a separate profile, producer, and runtime solely for three substantive documents. |
| Redirect old URLs to the new Blog/TIL paths   | Preserves inbound navigation.                            | The approved boundary is immediate retirement, and static export must not add aliases or compatibility behavior.                |
| Move all three substantive documents to TIL   | Uses one destination profile.                            | The localized preparation strategy is long-form guidance, while the binary-search solution is a concise learning record.        |
| Move solutions into `content/posts`           | Could connect solutions directly to the 14 Pillars tree. | `content/posts` is ZK-derived evergreen topic content, not a solution-record fallback.                                          |

#### 선택과 근거

- Move `content/Coding Test/_index.md` and its English locale peer to
  `content/Blog/coding-test-preparation.md` and
  `content/Blog/coding-test-preparation.en.md` as one locale-complete Blog
  pair.
- Move `content/Coding Test/2026/04/binary-search-variations.md` to
  `content/TIL/2026/04/binary-search-variations.md`.
- Delete the remaining twelve year/month `_index` scaffolds. They contain only
  navigation descriptions for the retired independent tree.
- Retain `coding-test` as a Blog/TIL category and discovery value. Remove its
  meanings as an independent content root, `content/coding-test` profile,
  `Coding Test` public target, `ct` target alias, dedicated authoring surface,
  route, navigation item, search section, sitemap node, and presentation mode.
- Return an ordinary 404 without `Location` for every old root, nested,
  paginated, and localized URL.
- Treat the current Blog/TIL content, routing configuration, validators, and
  tests as one boundary. A future successor change must update that boundary
  coherently and must not restore a redirect or compatibility stub implicitly.

The chosen option best satisfies the documented constraints while preserving explicit ownership, verification, and a safe successor-decision path.

##### Authority and Effect

The record status is `accepted` and its owner role is `architect`. It entered
the private source repository already accepted on 2026-07-19, as `VLT-0006`, in
commit `2a980dd986` ("Authorize Coding Test retirement"), together with the
Coding Test retirement inventory and decision fixtures of Spec 034. It moved to
this repository with its number, as PROD-ADR-0006, on 2026-12-16. Under the
[Documentation Policy](../../00.workspace/03.process/0003-documentation.md), an ADR is
accepted when its recorded status is `accepted` and the operator has merged the
pull request that set it.

#### 운영 영향 및 이관 대상

- **Positive**: storage, authoring, validation, and runtime boundaries align
  with the surviving Blog/TIL semantic profiles.
- **Positive**: the `coding-test` category remains available for discovery
  without owning a route or content type.
- **Positive at adoption**: three substantive documents were retained at
  reviewed, collision-free destinations. This records the retirement outcome,
  not their current availability; removed content is recoverable through Git history.
- **Negative**: old URLs immediately become unavailable and receive no
  compatibility response.
- **Negative**: restoring a distinct Coding Test product surface would require
  a new successor decision and a complete content/runtime contract.

Rollback Implications:

A successor ADR may restore the independent surface using Git history, but it
must restore content ownership, profiles, configuration, routes, tests, and
generated owners as one reviewed change. Restoring only a path, redirect, or
stub is not an accepted recovery path.

Supersession:

This ADR supersedes only ADR-0002's independent `Coding Test` storage,
publication, and routing boundary. ADR-0002 remains accepted for the hybrid PKM
model, Blog/TIL taxonomy stability, ZK/PARA separation, Calendar boundary, and
the requirement that future boundary changes use a successor ADR. This ADR
does not supersede the `coding-test` category under Blog or TIL. On 2026-10-21
[PROD-ADR-0081](0081-current-site-identity-and-rendering.md) separately superseded
ADR-0002's taxonomy-stability rule for the reader-facing categories and
navigation.

## 적용과 확인

### 적용 방법

The retirement took effect with the content, route and test changes whose
adoption results are listed under 확인 기준.

### 확인 기준

- At adoption, content checks verified that the Korean/English Blog pair and
  the TIL record existed under their canonical profiles. This historical result
  does not assert their current presence.
- At adoption, focused Web verification checked that the Blog/TIL destinations
  rendered and old root, nested, paginated, and localized URLs returned 404
  without `Location`. Current route behavior requires current verification.

## 관계와 출처

### 관련 문서

- supersedes in part: ADR-0002 PKM Content Architecture Boundaries
- requires: [Editorial Notebook Requirements](../../01.requirements/0006-full-blog-redesign-ia.md)
- verifies: Static Export E2E Smoke (`tests/e2e/static-export.spec.ts`)
- verifies: Content & Boundary Contract Tests (`tests/contracts/content-and-boundary.contract.test.ts`)
- Historical Blog strategy entry coding-test-preparation (removed; no longer kept)
- Historical TIL record binary-search-variations (removed; no longer kept)

### 외부 근거

No external source; the decision rests on the content boundaries and the operator's approval recorded above.
