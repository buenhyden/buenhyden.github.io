---
title: "Current Site Identity and Rendering"
version: "1.5.1"
type: "sdlc/product-architecture-decision"
status: "accepted"
owner: "architect"
updated: "2026-12-22"
artifact_id: "PROD-ADR-0081"
adoption: "accepted in the source repository as ADR-0081 (1.3.6); moved here as PROD-ADR-0081 under SPEC-0002 (operator 2026-12-16: 'approve options (1) to (3)')"
layer: "architecture"
supersedes: ["ADR-0080"]
scope:
  subject: "site"
  layer: "product"
---

# Current Site Identity and Rendering

## 문서 개요

### 목적과 독자

This record states how the static site identifies, links and renders its articles and areas, and which site identity carries forward. Maintainers and reviewers who change routes, discovery, media selection or Markdown rendering read it.

### 책임과 적용 범위

This decision covers the static site's article and area identity, its
discovery, link, search, taxonomy, OG and sitemap projection, media selection,
authored-Markdown rendering, and the site identity carried forward from
ADR-0080. It affects the site's route and rendering code and the editorial
notebook product architecture.

## 내용 계약

### 입력과 전제

REQ-0006 owns the durable reading outcomes. PRODUCT owns purpose and DESIGN owns
visual behavior. Source Markdown, classification dictionaries and Post/ZK
authoring remain unchanged and deferred. Earlier signed documents and Task
receipts are provenance for their original revisions, not current SITE fallbacks.

### 본문과 규칙

#### 개발 맥락과 제약

The human's current direction removes active Pillar and historical compatibility
grounds and requires renewal according to the purpose of Markdown-derived pages
and blog writing. SPEC-0105 v0.15.0 and its Plan recorded the Spec approval and
the implementation direction; SPEC-0105 has since completed and left the
repository. This ADR records that decision; its earlier proposed state did not
delay work already authorized by the Spec/Plan.

#### 검토한 기술 대안

Four article identity options were considered: retain the old routes and
crosswalks, put the area in every article path, use `/posts/<slug>/`, or
separate current article identity from discovery.

| Option                                                    | Benefit                                                                                           | Cost and Risk                                                                                                                           | Reason                                                           |
| :-------------------------------------------------------- | :------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------- |
| Retain the old routes and crosswalks                      | Keeps past addresses.                                                                             | Contradicts the current removal direction.                                                                                              | Rejected because it contradicts the current removal direction.   |
| Put the area in every article path                        | The observed corpus has no current collisions.                                                    | Reclassification would change article identity.                                                                                         | Rejected because reclassification would change article identity. |
| Use `/posts/<slug>/`                                      | Not stated in this ADR.                                                                           | Leaves old Pillar landing addresses in place.                                                                                           | Rejected because it does not meet the clean-break outcome.       |
| Separate current article identity from discovery (chosen) | Entries by current source slug, areas by registered area slug, one projection for every consumer. | Retired page and asset paths return ordinary 404 with no redirect, stub, noindex handoff, meta-refresh or service-worker compatibility. | Selected in the approved SPEC-0105 contract.                     |

Trade-offs:

1. Retain old routes, aliases, Pillar catalogue and crosswalks. This keeps past
   addresses but contradicts the current removal direction; rejected.
2. Put area in every article path. The observed corpus has no current collisions,
   but reclassification would change article identity; rejected.
3. Use `/posts/<slug>/`. This leaves old Pillar landing addresses in place and
   does not meet the clean-break outcome; rejected.
4. Separate current article identity from discovery: entries by current source
   slug, areas by registered area slug, one projection for every consumer.
   Selected in the approved SPEC-0105 contract.

#### 선택과 근거

Keep `/posts/` and `/en/posts/` as technical discovery indexes. Project selected
nonroot Posts to `/posts/entries/<source.slug>/` and area discovery to
`/posts/areas/<registered-area-slug>/`, with `/en` for English. Validate present
ASCII slugs, locale-level uniqueness and projection collisions before output.
Counts are observations, never caps. Preserve locale identity without inventing
translations or requiring locale variants to share a slug.

Current source `url` and current relative source references are build-only
locators to a currently selected source identity. They never create public
compatibility routes or an old-to-new registry. Do not consult source aliases,
Git history, Pillar lookup or historical exceptions. Render all links, anchors,
search, taxonomy, series, locale alternatives, OG and sitemap from one canonical
projection. Well-formed unavailable targets/anchors keep authored labels and a
localized unavailable cue without href, with bounded private diagnostics and
deferred source-owner handoff. Unsafe or ambiguous inputs fail the build.

Source-owned fields stay unchanged under their owner in the private writing
workspace: the dictionary's `legacy_pillar_crosswalk`,
`category_vocabularies.topic_reference` and `legacy_taxonomy_slugs`, and the
`/posts/<segment>/` form of a source `url`. Source and authoring producers may
read them; SITE route, discovery, search and media decisions do not. Removing
them is a separate source-owner change, made only after every SITE reader is
retired (SPEC-0105-AC-0022) and with that source owner's approval.
Amended 2026-11-05 (ADR-0093): the dictionary no longer carries these three
fields, and source routing follows ADR-0093.

Root Home/About/Projects and articles render authored Markdown. Current source,
form/subrole, area/domain, locale and named slots determine media. Prefer valid
authored media; registered representatives need current semantic/rights/slot
evidence. An optional representative may be absent. Invalid explicit/required
input, unsafe containment and required transform failures are errors. Preserve
valid authored inline images, intrinsic ratio and useful alternatives. Requested
avatar/project replacements need current visual and rights review; no inherited
raster family, dimensions, mirrors or budget is binding without justification.

The current approved WU-24 design parses authored Markdown first. Authored AST
HTML nodes render as privacy-checked literal text, including source pseudo-tags;
they never execute anchors, images or embeds. Supported figure/image/YouTube and
authoring-tool forms become typed validated nodes only outside code, inline
code, math, inline math and authored HTML. Figure source uses the contained
image resolver; caption, title and alternative remain text. YouTube accepts an
11-character validated ID and fixed safe iframe properties. Unknown or unsafe
arguments fail. No authored HTML-string interpolation or new generic
rehype-raw/sanitize dependency is introduced. Preserve trusted Shiki, KaTeX and
callout structures; fail remaining raw HAST before stringify with dangerous HTML
disabled. Rendering and asset collection consume the same prepared tree, and
literal examples select no copied asset. This is the selected design, not
implementation/test PASS.

Retained from ADR-0080: one personal publication. Home leads with the author,
selected writing and routes into essays, life records and learning; the learning
register keeps Notebook typography; no technical label, KPI panel, promotional hero
or proficiency score becomes global identity. Forms describe editorial shape,
Knowledge Areas describe subject, and practical Views group areas many-to-many,
with IDs and ko/en labels read from the dictionary and never a copied count. A View
never changes a document's primary area, publication state or source body. Search
stays one localized URL-backed page over one selected corpus, with query, scope,
empty/error recovery and keyboard access, and no second modal or hosted search.
Already retired `/coding-test/`, `/archives/` and `/highlights/` remain ordinary 404. The site stays a Next.js App Router static export with no runtime server,
redirect service, default server image optimizer or hosted search backend. Only
explicit `draft: false` is a production candidate, and noindex is not access
control. Both locales and themes, visible focus, reading order, missing media,
empty/error states, reduced motion and the five viewport boundaries stay required.
The local 44px target policy is not WCAG 2.2 AA target size, and differentiation
never relies on colour alone.

##### Authority and Effect

On 2026-10-20 the author asked for a review ("ADR-0081 검토후 진행"). That review
produced revision v0.2.0 (commit `f6c60696933609004e48cc03c368927146dd4791`): it
states which source-owned fields stay, carries forward the surviving ADR-0080
decisions and replaces ADR-0080 whole. The author accepted that revision the same
day with the reply "ADR-0081 승인"; this record's text is otherwise unchanged.

The record status is `accepted` and its owner role is `architect`. In the
private source repository, commit `6f1d9a38b3` set it to `accepted` on
2026-10-20, and pull request #450 merged that change the same day. It moved to
this repository with its number, as PROD-ADR-0081, on 2026-12-16. Under the
[Documentation Policy](../../00.workspace/03.process/0003-documentation.md), an ADR is
accepted when its recorded status is `accepted` and the operator has merged the
pull request that set it.

#### 운영 영향 및 이관 대상

Retired page and asset paths return ordinary 404, including nested paths, among
them the former `/posts/<segment>/…` article addresses and the
`/categories/<legacy-segment>/` hand-over pages. No
redirect, stub, noindex handoff, meta-refresh or service-worker compatibility is
generated. The source `url` field stays unchanged; its SITE consumption changes.
Source classification and authoring owners retain their separate contracts.
Current registered vocabulary such as C++→cpp, C#→csharp and Node.js→nodejs remains
explicit present normalization; a historical collision waiver cannot merge them.

As the Decision provides, the source owners later removed the listed
source-owned fields as separate changes: `legacy_taxonomy_slugs` in `e621daab67`
(2026-11-04), and `legacy_pillar_crosswalk` and
`category_vocabularies.topic_reference` with their readers under SPEC-0157
(completed).
New ZK topic drafts now record a source `url` under
`/posts/areas/<area-slug>/<slug>/`, still a build-only locator.

Recovery invalidates a failed generated artifact and uses a reviewed clean
rebuild or scoped preimages. Preserve source bytes, originals and prior
observations. A recovery must not silently reinstate retired public compatibility;
changing the current decision needs its own reviewed owner action.

Supersession:

This record replaces ADR-0080 as a whole record. ADR-0080 clauses 1,
2, 6 and 7, and the search and retired-root parts of clause 3, survive in the
Decision above. The rest of clause 3 (preserving existing public URLs and aliases),
clauses 4 and 5 (inherited media and the catalogue raster family, dimensions and
budget) and clause 8 (the IF-PRODUCT activation gate, now served by SPEC-0105
readiness) are replaced. ADR-0080 had already replaced ADR-0027 and ADR-0057; their
surviving meanings are only those listed here. SPEC-0105 superseded the SITE
clauses of SPEC-0098, SPEC-0099, SPEC-0108 and SPEC-0116. ADR-0080, ADR-0027 and
ADR-0057 have since been retired; the Retired Decision History WS-AD-0008 in the
private source repository records them with their Git sources. Apart from the
dated notes recorded in ADR-0002, this record leaves ADR-0002 unchanged.

On 2026-11-05 ADR-0093 partially superseded this decision: it replaced
paragraph 3 of 선택과 근거, the retained source-owned fields and the
`/posts/<segment>/` source `url` form. On 2026-12-18 `SPEC-0003` (retired, indexed in [Stage 03](../../03.specs/README.md))
further renewed the route, search, media, and sanitization architecture to the
current bilingual 6-topic blog (`/[locale]/archive/`, `/[locale]/entries/[slug]/`,
`/[locale]/pages/*`, `CommandPaletteModal` `⌘K` search, `rehype-sanitize`, and
`@buenhyden/design-system`, now installed from GitHub Packages) while preserving the clean-break 404
boundary for retired roots and the zero-runtime-server static export contract.

## 적용과 확인

### 적용 방법

SPEC-0105 carried the implementation and verification of this design; it was
delivered on `main` of the private source repository at `2e23e9a` and accepted
on 2026-11-05.

### 확인 기준

Readiness and actual normal/negative consumer tests precede affected execution.
This document claims no PASS, acceptance or publication of its own.

## 관계와 출처

### 관련 문서

- designs: Completed Spec SPEC-0105, with its completed Plan and reconciliation Task
- requires: [Requirement](../../01.requirements/0006-full-blog-redesign-ia.md)
- defines: [Editorial notebook product architecture](../01.descriptions/0006-editorial-notebook-product.md)
- relates: Workspace control plane architecture AD-0001, in the private source repository
- relates: [Product purpose](../../../PRODUCT.md) and [design system](../../../DESIGN.md)
- superseded in part by: ADR-0093 Knowledge Area source routing

### 외부 근거

No external source; the decision rests on the approved SPEC-0105 contract and the author's replies recorded above.
