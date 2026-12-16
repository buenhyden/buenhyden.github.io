# Product Specification: Buenhyden Personal Magazine

<!-- impeccable:product-schema 1 -->

> **Repository scope — 2026-12-15, revision 1.6.0.**
> This repository builds, renews and delivers the blog alone, so this document
> now describes only the blog at `https://buenhyden.github.io/`. The rules for
> the author's private writing workspace and for a second site that revision
> 1.5.0 added left this document with their owners. No blog reader-facing
> intent changes; the header carries no link to another site.

> **Amendment — approved 2026-12-14, revision 1.5.0.**
> Sections 1, 2, 5, 9 and 10 described a second site built from the same
> source. Revision 1.6.0 removed those parts from this repository.

> **Amendment — approved 2026-12-01, revision 1.4.0.**
> The owner confirmed in this conversation that consented Google AdSense is an
> intended surface. Section 10 now allows it and no other advertising surface.

> **Owner consolidation — 2026-12-01, revision 1.3.0.**
> This revision states the publication intake, the publication
> approval record and the retired Coding Test surface directly in this document,
> so the product boundary reads without other design records. No reader-facing
> intent changes.

> **Amendment — approved 2026-09-20, revision 1.0.0.**
> The user approved the presented revision 0.1.0 in this conversation. This
> revision records that approval and retains all explicit HOLDs. It does not
> approve visual renewal, change current runtime behavior, or grant publication.

> **Owner and state refresh — 2026-11-26, revision 1.2.1.**
> The renewal specification is completed and retired; the site-direction
> decision record is current, and implementation proof lives with the site
> source and its tests. A Home without a selected lead keeps the editor note as
> its cover instead of an empty-state headline. No product intent changes.

> **Current requirement alignment — 2026-11-04, revision 1.2.0.**
> This revision aligns the document with the current publication requirements
> and the current source. It adds the classification grammar and the reviewed renewal
> alternatives, and corrects the draft rule and the removed `SearchModal`. The
> magazine plus learning Notebook direction is not reselected. Visual
> implementation remains with the reader-surface owner, and publication remains
> a separate decision.

> **Current renewal contract — 2026-10-19, revision 1.1.0.**
> The current site renewal specification and its approved Plan implement the current human direction:
> renew the Markdown-derived publication and remove active Pillar and historical
> compatibility grounds. The successor choice is accepted as an
> architecture decision. Actual implementation, acceptance and publication evidence remain in
> the owning Tasks. Registered vocabularies are extensible, not fixed counts.

### Approved knowledge and authoring amendment

Affected source, media and routing contracts precede only the consumers that use them.
The publication supports author-written essays and nontechnical records without
requiring a fabricated research source; technical and research claims retain their
actual evidence requirements. Learning subject, intended outcome and evaluation
context are independent, so language, examinations and free study can overlap.

Content is stored as entries / collections / pages. Authored body, language,
source relationships and authoring roles remain source-owned. SITE projects
selected nonroot Posts to `/posts/entries/<current source.slug>/` and area
navigation to `/posts/areas/<registered-area-slug>/`, with `/en` for English.
Current authored area-index documents remain reader documents at their current
projected identity. Source aliases and historical paths create no public routes.

Technical classification adopts the user-selected N19 direction, called
Knowledge Areas, with foundational and practical perspectives as separate views.
The area IDs are registered in the classification dictionary (nineteen today:
seventeen from CS2023 plus the local QC and ROB areas), and every
technical source carries one recorded area assignment in that dictionary.

Development shows the whole valid content set regardless of boolean draft state.
Production candidates require explicit `draft: false`; release authorization and
safety checks remain separate. Every document must carry a boolean `draft`: a
missing or non-boolean value fails both profiles, and no legacy default applies.

The renewal preserves valid authored inline imagery and compact learning
presentation. Current source identity and named slots decide representative
media. An optional representative may be absent; explicit/required invalid input
or a failed required transform is an error. New project imagery needs current
semantic, rights and human visual review. On 2026-11-04 the author kept the
current workspace illustration as the About image and withdrew the portrait
replacement request.
No predecessor raster family, dimensions or budget supplies their authority.

## 1. Product purpose and positioning

Buenhyden is a personal editorial publication for one author's technical notes,
learning notes, daily records, and refined essays across many subjects. It makes
a growing body of writing easy to find, read, revisit, and maintain without
flattening every piece into the same content-feed format.

The intended impression is calm, intelligent, reflective, restrained, and
long-kept. The site is a public record of sustained practice and thought, not a
product being sold. Its closest metaphor is an edited personal magazine with a durable index: authored in voice, selective in presentation, and precise in retrieval. The Notebook is the compact learning register within that shared identity.

The reading experience is the product. The whole site is a brand surface, while
finding, classifying, searching, and reading must meet a product-level standard
of clarity.

This contract governs the personal blog at `https://buenhyden.github.io/`, the
publication this repository builds and delivers. Its voice, shell, tokens and
readers follow `DESIGN.md`. The header carries no link to another site, and the
home cover promotes nothing.

### Renewal alternatives

The renewal was re-evaluated as if starting from the reader's purpose, not from
the open-defect list. Three paths were compared:

| Alternative                          | Decision    | Reason                                                                                                                                                                                                                                                                   |
| :----------------------------------- | :---------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reuse with bounded corrections       | Adopted     | The editorial cover, three reading modes, authored Markdown, classification, localized Search, About and recovery already serve the reader jobs above. Gaps are local journeys and contracts, corrected where they occur, with existing routes and content meaning kept. |
| Partial replacement of page families | Not adopted | Added in this revision; the 2026-11-02 comparison did not weigh it. No current evidence shows a family failing its reader job. A reader-surface owner may propose it with measured evidence.                                                                             |
| Full reconstruction                  | Rejected    | It shows no reader benefit over reuse and widens regression across routing, locale, media and accessibility. It would also re-open the already selected magazine plus learning Notebook direction without new evidence.                                                  |

The comparison rests on the scoped browser emulation recorded for source
`d51496540e`, across the route families, widths, locales and themes selected
there, with known product gaps listed. Real devices, assistive technology,
actual 200% UI zoom and field performance were not observed. Rendering surfaces changed after that emulation, among them Search, the section
readers, About, TIL and the taxonomy explorers. Their later browser evidence
belongs to the owning Tasks. This revision took no new rendering, and the reader-surface
owner re-observes the current screens.
Accessibility targets follow WCAG 2.2 level A and AA. The 44 by 44 CSS-pixel
hit area below is a local policy stricter than WCAG 2.5.8 (24 by 24, AA), not a
restatement of it.

## 2. Production-source declaration

The sole production source is the Next.js application in this repository.

- The product remains a Next.js 16 App Router application using React 19 and
  Tailwind CSS 4.
- GitHub Pages remains the static-export delivery target. The generated export
  and the currently deployed legacy site are outputs or comparison evidence,
  never a second source of truth.
- Jekyll and Chirpy assets, templates, information architecture, and visual
  conventions have no production authority.
- Published writing comes only from `content/**`, which receives posts only
  through a publication pull request from the author's private source
  repository. The site implementation and the design and governance documents
  are never post sources. No public output exposes a workspace folder or private
  source locator, in either profile and on Home as on every other page.
  Including drafts in development does not relax this.
- This document does not own implementation file paths or test procedures; they live with the site source and its tests.

The product contract must remain achievable without a runtime application
server.

Root Home, About and Projects render authored Markdown through the source
pipeline; page composition must not replace authored body with hardcoded copy.
Projects presents authored work and usable project images, and About presents
the author's accepted workspace illustration with the authored identity.

An article may carry an authored `reviewed` calendar date and `corrections`
entries, each with a valid date and a nonempty summary; the reader sees them
beside the article. Validators reject malformed values and never invent a review
date. A changed public body without a new review date or correction is reported
as a warning; the warning neither approves publication nor changes the URL or
draft state.

### Publication intake

The blog is the public end of the author's writing; where a post was written
is outside this repository.

| Root         | Relation to the publication                                                   |
| :----------- | :---------------------------------------------------------------------------- |
| `content/**` | The only post source, received through publication pull requests              |
| Site source  | Builds and exports the site; never edits post source or classification values |

- A post reaches `content/` only through a publication pull request; merging
  it needs the owner's explicit approval.
- Public output carries no private path, note ID, hash or provenance of a
  contributing source.
- Setting `draft: false` needs its own explicit approval. An approved
  `draft: false` under `content/entries` is listed in the repository-root
  `.publish-approval.json`, and the publish gate
  (`npm run validate:publish-gate`) fails any `draft: false` file missing from
  it. A passing gate is readiness, not authorization, and `noindex` is not
  access control.

## 3. Readers and core reading jobs

| Reader                          | Need                                                                | Core job                                                                                                    |
| :------------------------------ | :------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------- |
| Answer-seeking technical reader | A trustworthy explanation, example, or decision trail               | Reach the relevant note, understand its structure, inspect code, and continue to related technical material |
| Reflective reader               | The author's considered voice across essays and daily records       | Choose a piece by theme or editorial emphasis and read without technical chrome                             |
| Learning-log reader             | Short, accumulated records of practice                              | Scan recent TIL entries, then re-enter by topic or tag when chronology is insufficient                      |
| Returning reader                | A remembered article or a broader thread                            | Search, browse categories and tags, or follow a series without knowing the date                             |
| Author and operator             | A durable publication that accepts new writing without layout churn | Publish within a stable content mode, taxonomy, language, and route model                                   |

Across those readers, the product must support these jobs:

1. Recognize the three reading modes before opening an article.
2. Find a known piece quickly through search or classification.
3. Discover an unknown piece through editorial selection, topic, tag, or series.
4. Read long prose, code, and short logs without losing place or context.
5. Move from home to a section, detail article, taxonomy result, search, and
   About in a continuous flow.
6. Perform the same work in Korean and English, in light or dark mode, with a
   keyboard or pointer.

## 4. Content modes

The three current route families provide reading postures, not a cap on editorial forms or subjects. Personal magazine presentation gives essays, life records and technical/nontechnical learning equal standing. Date is useful metadata, not the universal organizing principle.

| Mode                     | Content                                                                  | Reading posture                                                                              | Discovery model                                                                                                                                          |
| :----------------------- | :----------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Technical notes          | Technical articles, architecture notes, references, and decision records | Locate an answer, follow evidence, inspect code, and traverse a structured body of knowledge | Technical hierarchy, category, tag, series, and search; date is secondary. Registered Knowledge Areas and practical views provide subject browsing here. |
| Essays and daily records | Refined essays, retrospectives, observations, and everyday writing       | Follow a sustained authorial argument or reflection                                          | Editorial selection, subject, series, and related writing; chronology may be shown but is never required.                                                |
| TIL and learning logs    | Short learning notes, experiments, and micro-records                     | Scan quickly, open useful fragments, and connect them to broader learning                    | Chronology is the default view, supplemented by topic, tag, and search so undated or remembered-by-subject work remains findable.                        |

About, taxonomy, search, and recovery pages support these modes; they are not
additional content modes. Technical notes, essays, daily records, and TIL all
remain recognizably written by the same person.

### Classification grammar

A reader asks different questions of a piece: how to read it, what shape it
takes, what it is about, and what it continues. Each question has one axis, and
no axis stands in for another. The registered vocabularies grow; the counts
below are today's observations, not limits.

| Axis             | Question                             | Current source                                                                                                                        | Examples                                                                                              |
| :--------------- | :----------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------- |
| Reading mode     | How is it read?                      | Route family: Posts, Blog or TIL                                                                                                      | A technical note, an essay, a learning log                                                            |
| Editorial form   | What shape does it take?             | `content_kind` and `content_subkind`                                                                                                  | essay (travelogue, reflection), review (book, product, experience), tutorial, reference, report, note |
| Subject category | What is it about?                    | `categories`: slugs from the dictionary's category vocabulary, each with a definition and exclusions                                  | travel, health, language, culture, growth, dev                                                        |
| Domain           | Which broad life area holds it?      | The dictionary's broad grouping (learning, culture, life), recorded only by its labels and `public_category`, not by a document field | culture holds travel; life holds health                                                               |
| Knowledge Area   | Which technical subject?             | The dictionary's recorded assignment for the source: 17 CS2023 areas plus local extensions (today QC and ROB)                         | os, sec, ai                                                                                           |
| Practical View   | Which working perspective?           | Many-to-many dictionary views over Knowledge Areas                                                                                    | backend, web, operations                                                                              |
| Learning context | Is it tied to an exam or credential? | Dictionary exam families                                                                                                              | language-test, certification, civil-service                                                           |
| Tags             | Which cross-cutting terms?           | `tags` slugs; an unregistered tag that the vocabulary permits stays valid                                                             | ai-agent, testing                                                                                     |
| Series           | What does it continue?               | Catalog entry with a stable id and slug and a human display title per locale                                                          | A titled multi-part sequence                                                                          |

Form and subject never substitute for each other: a travel essay is form
`essay` (subkind `travelogue`) with subject `travel`, and a health review is
form `review` with subject `health`. A travelogue whose real subject is a
culture takes `culture`, not `travel`, as the category definitions require.
Learning is open beyond technology. A foreign-language log is form `note`
(subkind `language-note`) with subject `language`, read in TIL, and an exam
family is added only when it serves an exam. A technical tutorial is form
`tutorial` with a Knowledge Area and any number of Views, read in Posts. A
series slug is never shown as its title. The 14-Pillar scheme is not an axis
and does not return.

This follows the separation in established publishing systems. Ghost keeps
each post in exactly one collection that sets its URL, while tags and channels
filter without changing it. Astro content collections separate the content
schema from page generation. Here the route family is the single collection,
and every other axis is a many-to-many filter that never changes a document's
identity.

## 5. Route roles

Korean canonical routes and their `/en/` counterparts have equal product
authority.

The S02 clarification (2026-11-02, revision 1.1.1) makes existing Area,
Projects and About-detail journeys explicit. A translated detail exists only
when selected authored content supplies it; navigation uses current locale
availability and recovery rather than inventing an English destination.

| Route family                                                            | Product role                                                                                                                                                                                                                                                                                                                                                                    |
| :---------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`, `/en/`                                                             | Editorial cover: establishes the publication, presents an editor note and lead, exposes three reading paths, and continues into a restrained current ledger of articles (section landings are reading paths, not ledger entries). Without a selected lead, the editor note is the cover; absence is never the headline. It is not a marketing landing page or latest-post feed. |
| `/posts/`, `/en/posts/`                                                 | Technical-notes index: browses the technical corpus by structure and subject, with Knowledge Areas, editorial forms and registered practical views kept distinct.                                                                                                                                                                                                               |
| `/posts/entries/<slug>/`, `/en/posts/entries/<slug>/`                   | Technical reader: supports structured prose, code, local technical navigation, and useful in-article orientation.                                                                                                                                                                                                                                                               |
| `/posts/areas/<registered-area-slug>/` and available `/en/` equivalents | Knowledge Area discovery: enters from Posts or classification, selects technical writing by a registered subject, and opens current entries without changing article identity. Return to Posts or broaden discovery through tags and search; explain a valid empty selection and retain recovery.                                                                               |
| `/blog/`, `/en/blog/`                                                   | Essay and daily-record index: offers an edited, prose-led selection rather than a generic archive.                                                                                                                                                                                                                                                                              |
| `/blog/[...slug]/`, `/en/blog/[...slug]/`                               | Essay reader: protects a quiet, single-flow reading experience.                                                                                                                                                                                                                                                                                                                 |
| `/til/`, `/en/til/`                                                     | TIL index: provides a chronological learning ledger with non-chronological re-entry by topic and tag.                                                                                                                                                                                                                                                                           |
| `/til/[...slug]/`, `/en/til/[...slug]/`                                 | Learning-log reader: presents a concise note with code and related context when present.                                                                                                                                                                                                                                                                                        |
| `/categories/`, `/tags/`, `/series/` and `/en/` equivalents             | Classification explorers: categories provide broad subjects, tags provide cross-cutting terms, and series provide an ordered reading sequence.                                                                                                                                                                                                                                  |
| `/search/`, `/en/search/`                                               | The only public search surfaces: persistent retrieval over one canonical published corpus. A reader may select one content-kind or Knowledge Area or practical-view scope in the URL, including without a text query. Header and mobile navigation expose one localized page link, never a simultaneous modal trigger.                                                          |
| `/about/`, `/en/about/`                                                 | Author context: explains the person, practice, experience, interests, and working methods without scoring proficiency.                                                                                                                                                                                                                                                          |
| `/about/projects/`, `/en/about/projects/`                               | Selected-work index: presents the authored introduction and selected work, leads to current project details and returns directly to About. Optional rights-cleared documentary media supports recognition; titles, summaries and links remain useful without it.                                                                                                                |
| `/about/[...slug]/` and available translated detail routes              | Author and project reader: preserves the authored account of work, experience or practice in a quiet reading flow, with parent orientation and a return to About or Projects. It does not impose the technical hierarchy or proficiency scores.                                                                                                                                 |
| 404                                                                     | Recovery surface: acknowledges the missing route and offers search, current writing, and primary reading paths.                                                                                                                                                                                                                                                                 |

The header navigation lists only this site's routes; it carries no link to
another site.

Reader pages may end with comments from the public repository's GitHub
Discussions (giscus) when the page sets `showComments` and site config defines
`[giscus]`. Comments are optional, sit after the article and never replace it.
The owner confirmed this current feature on 2026-11-05.

Classification term and series details inherit their explorer's purpose and
provide a return to that explorer. A reading mode, editorial form, subject,
practical View and ordered series remain different concepts. TIL's Search link
opens the localized global Search contract and must not imply an unsupported
collection filter. Taxonomy links retain their separately supported section
scope; a section name is not automatically an editorial form. The owning Task
records current behavior and any remaining caller/consumer correction.

## 6. Brand surface and product-grade internal flow

The boundary is a difference in emphasis, not a division into branded and
unbranded pages.

| Layer              | Responsibility                                                                                           | Strongest expressions                                                                           |
| :----------------- | :------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| Brand chassis      | A single authorial voice, quiet materiality, editorial restraint, and durable identity across every page | Global header and footer, home cover, essay reading, About, 404, and all system states          |
| Product-grade flow | Accurate retrieval, legible classification, predictable state, and uninterrupted reading                 | Technical navigation, TIL scanning, taxonomy, search, in-article navigation, and recovery links |

Product controls must inherit the publication's restraint; brand expression
must never obscure task clarity. The technical taxonomy is local to technical
surfaces and cannot become the global identity. The home cover cannot become a
conversion funnel, and internal tools cannot become dashboard chrome.

Because the boundary is emphasis rather than division, it needs one decidable
consequence rather than a matter of taste. That consequence is how a reader
recognizes an entry before opening it:

| Register    | Surfaces                                                                                 | Recognition instrument                                                                                                                                                             |
| :---------- | :--------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Brand**   | Home, essay index and reader, About, About projects, 404 and recovery                    | Current authored documentary media or reviewed generated replacements for the named purpose, with rights, semantic and human visual evidence; no inherited catalogue fallback      |
| **Product** | Posts index and technical reader, TIL index and reader, Categories, Tags, Series, Search | Purpose-specific current media in named slots, including Search; absent optional representatives are text-only, while invalid explicit/required input and required transforms fail |

Every surface retains the shared identity; page purpose and the named slot
decide media use. Home and essay/life selections may show rights-cleared authored
media. Learning retains a compact Notebook register. Search rows may show a
valid authored or registered entry thumbnail with a text alternative. The
2026-10-29 SITE master requires a representative for each searchable entry:
valid authored media, exact current registration, then explicitly approved
primary-Area and form Search scopes. A missing eligible representative blocks
the build; an exception requires its own authenticated document/revision decision.
Other optional representative slots retain readable text when absent. Invalid explicit/required media
and required processing failures are errors. The selected-classification summary remains
separate. Reader covers remain authored-only. No arbitrary stock, private source
path is authorized. New generated artwork needs current semantic, rights,
source-reference and human visual evidence for its slot.

Knowledge Areas, editorial forms and many-to-many practical views come from the
existing dictionary. Registered IDs and labels are not copied into fixed-count
guards. Active Pillar navigation, crosswalk lookup, frozen historical slugs,
fixed source bijections and public media aliases retire. Media uses current
source/slot evidence, intrinsic ratio, meaningful alternatives and explicitly
justified delivery budgets. Resolution and presentation remain separate, and
the website never edits source classification.

The target follows the recorded personal magazine choice with learning Notebook
treatment, which this document and `DESIGN.md` state; implementation and pinning
tests live with the site source, and runtime evidence stays separate from this
target.

## 7. Korean, English, and accessibility

Korean and English are first-class product surfaces.

- Each canonical Korean route has an equivalent English route when equivalent
  content exists; neither locale may be a structurally weaker fallback.
- Navigation, classification, search, state messages, metadata, and recovery
  actions preserve the same information hierarchy in both languages.
- The document language must match the rendered locale, including the root
  `lang` value.
- Missing translation or content is disclosed honestly and offers a useful
  next route; it must not silently lead to 404.
- An English edition is a natural English edit of the reviewed Korean version.
  It keeps the meaning, conditions, figures, code, quotations and uncertainty,
  and it is never a literal machine rendering. A document without an English
  edition has no English route or locale alternate.

Accessibility is a release condition, not an enhancement. The complete reading
flow must work with keyboard navigation and visible focus. Text and controls
must retain readable contrast in both themes, interactive targets must remain
usable on touch screens, reduced-motion preferences must be respected, and
missing media must degrade without broken controls or layout.

## 8. Current routes and retired-route recovery

The deployed site is a legacy comparison baseline, not a replication target.
Jekyll and Chirpy visual language is retired.

- Current navigation, taxonomy, search results, feeds, and internal links emit
  canonical Next.js routes only.
- Retired roots, old Posts paths, aliases, category stubs and retired media paths
  receive ordinary 404 responses, including nested paths. They emit no redirect,
  meta-refresh, service-worker handoff or compatibility metadata. The retired
  roots include `/coding-test/`, `/archives/`, `/highlights/`, the former
  `/posts/<segment>/…` article addresses and `/categories/<legacy-segment>/`
  hand-over pages.
- Coding Test is not a reading mode, route family or content root. Coding-test
  writing is a Blog or TIL document with the `coding-test` category, and
  restoring a separate surface would need a complete new content, route and
  test contract.
- Current source `url` and current relative references may locate a selected
  source identity at build time; output contains only its current canonical href.
  They never publish the locator address or consult source aliases.
- A well-formed authored reference with no selected target or valid anchor keeps
  its label with a localized unavailable cue and no href. Unsafe or ambiguous
  identity fails the build. Source repair remains deferred.

## 9. Deployment-completion acceptance

A redesign deployment is approved only when all of the following are true on
the exported GitHub Pages artifact:

| Area                      | Approval criterion                                                                                                                                                                                                                                                                                                                                                       |
| :------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canonical routing         | Home, every index and detail family, Categories, Tags, Series, `/search/`, About, and 404 exist in their intended Korean and English forms. Export-wide internal-link validation reports zero broken destinations.                                                                                                                                                       |
| Search and classification | `/search/` and `/en/search/` are the sole public search UI over one canonical published inventory, and the header exposes exactly one localized page-link affordance. The former `SearchModal` has been removed from the source, and no second search affordance returns. Every result and taxonomy link resolves, and empty, loading, and error states retain recovery. |
| Content modes             | Technical notes, essays and daily records, and TIL are distinguishable in hierarchy and reading posture without fragmenting the author's voice. Knowledge Areas and practical views remain local learning navigation.                                                                                                                                                    |
| Language                  | Korean and English provide equivalent navigation and task coverage, and every rendered document declares the correct language.                                                                                                                                                                                                                                           |
| Theme                     | Light and dark preserve the same semantic hierarchy, readable contrast, focus visibility, and state meaning.                                                                                                                                                                                                                                                             |
| Responsive behavior       | The audited surfaces pass at 320, 390, 768, 1024, and 1440 CSS pixels without page-level horizontal overflow. At 1024, a technical reader never compresses tree, prose, and TOC into three unusable columns.                                                                                                                                                             |
| Accessibility             | The end-to-end keyboard flow completes, dialogs restore focus, controls have accessible names and valid semantics, essential targets provide at least a 44 by 44 CSS-pixel hit area, and no critical or serious accessibility finding remains on the audited surfaces.                                                                                                   |
| Resilience                | 404, loading, empty, error, missing-image, long-title, and long-code states remain legible and actionable. An absent optional representative is text-only with no empty image box. Explicit/required invalid media and required processing failures are errors. Long code scrolls internally.                                                                            |
| Recognition media         | Every recognition instrument the export references is fetchable from the deployed origin. For each registry record, the delivered artifact returns 200 with the expected media type and non-zero length; no rendered plate 404s. Source-side bijection alone does not satisfy this row, because the registry addresses a delivered file the source check never touches.  |
| Compatibility             | Retired paths return ordinary 404; canonical links, search, locale alternatives and metadata expose no locator or compatibility path.                                                                                                                                                                                                                                    |
| Visual integrity          | The deployed result contains none of the prohibited product or visual patterns defined here and in `DESIGN.md`.                                                                                                                                                                                                                                                          |

## 10. Non-goals and prohibited patterns

### Non-goals

- Accounts, authentication, membership, or a publishing dashboard
- Signup or conversion funnels, newsletter pop-ups, and promotional campaigns
- Advertising surfaces other than consented Google AdSense, analytics summaries,
  KPI reporting, or public metrics. AdSense and Google Analytics load only after
  the reader allows them in the consent panel; without that choice neither loads.
- A social feed, community platform, or algorithmic recommendation product
- Runtime-server features that contradict the static-export deployment model
- Reproducing the deployed legacy site's structure or appearance

### Prohibited product patterns

- A SaaS landing page, developer portfolio template, or Medium/Dev.to clone
- Marketing hero copy, promotional calls to action, or metric cards
- Public UI copy that carries internal or machine-like wording
- Global branding based on 14 Pillars or any technical-only label
- Skills, experience, or author identity expressed as proficiency meters or
  scores
- Jekyll/Chirpy navigation or visual conventions retained for familiarity
- A single generic archive presentation imposed on technical notes, essays,
  and TIL

Detailed visual prohibitions belong to `DESIGN.md`.

## Business site (interim)

The business site at `https://buenhyden.pages.dev/` lives in this repository
for an interim period, until it moves to its own private repository. This
document does not govern it; its product rules are recorded in the
[business site data pack](docs/90.references/03.data/0001-business-site-product-design/README.md).

## Document boundary

- This document owns purpose, audience, reading jobs, content modes, route
  roles, product boundaries including the publication intake, release
  outcomes, and non-goals.
- Classification values live in `config/content/`; deployment operation lives
  in `docs/05.operations/`.
- `DESIGN.md` owns visual language, tokens, layout, component boundaries,
  states, responsive behavior, and accessibility design contracts.
- Stage 01 Requirements owns durable publication
  requirements. Current implementation and proof live in `src/**`,
  `scripts/**`, `tests/**`, and `package.json`; this document does
  not duplicate them.
