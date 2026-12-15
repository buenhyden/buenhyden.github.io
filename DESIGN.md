---
name: quiet-editorial-notebook
description: The visual and interaction contract for Buenhyden's bilingual personal editorial publication.
north_star: Personal Magazine with Learning Notebook
---

# Design Specification: Personal Magazine with Learning Notebook

## 1. The only design north star

The selected direction is a **personal magazine base with learning Notebook treatment**, one shared identity. This document states that accepted direction; the renewal
specification that carried it is completed. Quiet Editorial
Notebook remains the learning register, not a competing site theme. This current
contract revision is 1.3.0 (2026-12-15): this repository builds the blog alone, so the second site's rules that revision 1.2.0 (2026-12-14) added to sections 4, 5 and 12 left this document, and the header carries no link to another site. Revision 1.2.1 (2026-12-15) named the optional engagement API in section 13.
It should feel like one author's carefully catalogued, long-kept publication:
calm, intelligent, reflective, restrained, and materially warm without becoming
nostalgic decoration.

The approved direction gives catalogue-led structure priority and uses
bound-volume warmth as a supporting quality. Ruled indexes, precise alignment,
and clear reading paths provide order. Warm paper, measured serif display, and
selective documentary imagery provide humanity. These are complementary
qualities of one system, not separate themes or named sub-brands.

Every page carries the brand through voice, type, color, spacing, and restraint.
Product-grade navigation and reading tools sit inside that chassis. Technical
surfaces may be cooler and denser; essay surfaces may be warmer and more
spacious; both must remain unmistakably the work of the same author.

## 2. Color and semantic tokens

`globals.css` is the token vocabulary. Components consume semantic variables;
they do not introduce route-specific palettes or category rainbow colors.

### Canonical pairs

| Token                       | Light                     | Dark                      | Semantic use                                          |
| :-------------------------- | :------------------------ | :------------------------ | :---------------------------------------------------- |
| `--background`              | `250 249 245` (`#FAF9F5`) | `20 19 17` (`#141311`)    | Site canvas                                           |
| `--foreground`              | `20 20 19` (`#141413`)    | `236 233 226` (`#ECE9E2`) | Primary text and headings                             |
| `--surface`                 | `245 240 232` (`#F5F0E8`) | `27 25 22` (`#1B1916`)    | Section bands and quiet differentiated surfaces       |
| `--surface-foreground`      | `20 20 19`                | `236 233 226`             | Text on `surface`                                     |
| `--panel`                   | `239 233 222` (`#EFE9DE`) | `31 29 26` (`#1F1D1A`)    | Modal, rail, and contained support surfaces           |
| `--panel-foreground`        | `20 20 19`                | `236 233 226`             | Text on `panel`                                       |
| `--interactive`             | `250 249 245`             | `24 23 21` (`#181715`)    | Interactive control surfaces                          |
| `--interactive-foreground`  | `20 20 19`                | `250 249 245`             | Text on interactive surfaces                          |
| `--muted`                   | `245 240 232`             | `27 25 22`                | Subdued background only                               |
| `--muted-foreground`        | `108 106 100` (`#6C6A64`) | `166 160 150` (`#A6A096`) | Secondary text that still passes contrast at its size |
| `--primary`                 | `41 151 255` (`#2997FF`)  | `41 151 255`              | Interactive emphasis                                  |
| `--primary-strong`          | `0 102 204` (`#0066CC`)   | `41 151 255`              | Accessible link and action text                       |
| `--primary-foreground`      | `255 255 255`             | `255 255 255`             | Text on primary actions                               |
| `--signal`                  | `204 120 92` (`#CC785C`)  | `204 120 92`              | Sparse editorial emphasis                             |
| `--signal-strong`           | `169 88 62` (`#A9583E`)   | `204 120 92`              | Accessible signal text                                |
| `--signal-foreground`       | `255 255 255`             | `255 255 255`             | Text on signal surfaces                               |
| `--border`, `--input`       | `230 223 216` (`#E6DFD8`) | `68 63 56` (`#443F38`)    | Hairlines and field boundaries                        |
| `--ring`                    | `0 113 227` (`#0071E3`)   | `0 113 227`               | Focus indication                                      |
| `--reading-surface`         | `250 249 245`             | `28 26 23` (`#1C1A17`)    | Long-form reading plane                               |
| `--reading-foreground`      | `20 20 19`                | `236 233 226`             | Long-form text                                        |
| `--product-dark`            | `24 23 21`                | `24 23 21`                | Code-window canvas in both themes                     |
| `--product-dark-elevated`   | `37 35 32` (`#252320`)    | `37 35 32`                | Elevated code chrome                                  |
| `--product-dark-foreground` | `250 249 245`             | `250 249 245`             | Code-window text                                      |
| `--product-dark-muted`      | `204 200 190` (`#CCC8BE`) | `204 200 190`             | Secondary code metadata                               |
| `--product-dark-border`     | `51 65 85`                | `51 65 85`                | Code-window boundary                                  |
| `--destructive`             | `185 28 28` (`#B91C1C`)   | `220 80 80` (`#DC5050`)   | Error and destructive meaning only                    |

`--card`, `--popover`, `--secondary`, and `--accent` are derived semantic
aliases of panel or surface tokens, not additional colors. Tailwind's
`--color-*` aliases expose the same meanings. `--body-warm` and
`--night-notebook-deep` may support text and depth, but cannot become competing
brand palettes.

### Use rules

- `primary` means interaction; `signal` means sparse editorial emphasis.
  Neither is decorative fill.
- Information cannot depend on color alone. Active state requires text,
  position, shape, or an accessible state in addition to color.
- Hairlines and flat tonal shifts create hierarchy. Core shadows remain `none`;
  elevation cannot turn the publication into floating cards.
- `--notebook-grid`, `--notebook-spine`, `--page-wash`, and `--page-overlay`
  remain visually inactive. Background patterning does not create identity.

## 3. Korean and English typography

Three families, each holding a job no other family can perform:

| Family           | Token                                           | Owns                                                         | Weights          |
| :--------------- | :---------------------------------------------- | :----------------------------------------------------------- | :--------------- |
| Source Serif 4   | `--font-display-serif` → `--font-display-latin` | Latin display only: covers, article titles, section headings | 400–700 variable |
| IBM Plex Sans KR | `--font-body-sans` → `--font-sans`              | All prose, navigation, controls, and **Korean display**      | 400, 600         |
| JetBrains Mono   | `--font-display-mono` → `--font-mono`           | Code, timestamps, counts, and catalogue classmarks           | 400, 600         |

### The bilingual display rule

Source Serif 4 carries no Hangul, so display is **locale-switched** rather than
mixed. `--font-display-active` resolves to the Latin serif by default,
and `:lang(ko)` swaps it to the Korean sans stack.

- One title renders in one face. A Korean title containing English words stays
  entirely in IBM Plex Sans KR; a Latin title stays entirely in Source Serif 4.
  Mid-title face mixing is a defect, not a feature.
- `--font-display-latin` ends in the Korean sans stack so a Korean proper noun
  inside a Latin-locale heading resolves to the same face Korean display uses,
  never an arbitrary system serif.
- Korean display is therefore _sans_ and Latin display is _serif_. This is
  deliberate: it is the only way to keep one face per title without shipping a
  heavy Korean serif webfont. Do not "fix" it by forcing a serif on Korean.

### Role scale

| Role              | Size                                    | Line height             | Family  | Authority and rules                                                                                                                                                                                            |
| :---------------- | :-------------------------------------- | :---------------------- | :------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cover title       | Latin up to `68px`; Korean up to `60px` | Latin `1.08`; KO `1.15` | display | `.type-cover-title`; Home's single authored focal title; never reused by an index or reader                                                                                                                    |
| Page title        | `32–44px`; Korean optical cap `42px`    | Latin `1.16`; KO `1.22` | display | `.type-page-title`; one consistent hierarchy for indexes, Search, About, and recovery                                                                                                                          |
| Reader title      | mode-fluid, no larger than `44px`       | `1.14–1.22`             | display | `.type-reader-title`; essay, technical, and TIL modes change cadence without changing font identity                                                                                                            |
| Entry title       | `18–24px`                               | Latin `1.32`; KO `1.42` | display | `.type-entry-title`; catalogue and ledger rows wrap naturally instead of shrinking                                                                                                                             |
| Deck              | `16–18px`                               | Latin `1.8`; KO `1.85`  | body    | `.type-page-deck` or `.type-reader-deck`; bounded to `65ch`; optional, never a second title                                                                                                                    |
| Body              | `16px` floor; long-form may use `17px`  | `1.75–1.8`              | body    | `.type-reader-prose`; Korean `65ch` (the reader prose column), Latin at most `56ch` (under 80 characters in the body face; `64ch` measured 86–88) within the 720px maximum; paragraphs use `text-wrap: pretty` |
| Metadata          | `13px`                                  | `1.6`                   | mono    | `.type-meta`; tabular numbers; carries date, count, subject, series, and compact status; Hangul and the word space in it use the body sans                                                                     |
| Code              | `14px`                                  | `1.7`                   | mono    | `.type-code-block`; ligatures off; scrolls internally and never widens the document                                                                                                                            |
| Thumbnail caption | `0.8rem`                                | `1.6`                   | body    | `.notebook-figcaption` and `.type-thumbnail-caption` share one rule; 70% ink; weight `400`; pretty wrapping                                                                                                    |
| Optional folio    | `12px`                                  | `1`                     | mono    | Only when current discovery needs it; accessible HTML, never a Pillar identity requirement                                                                                                                     |
| Classmark         | `12px`                                  | `1.2`                   | mono    | `.type-classmark`; visible Latin abbreviation in both locales; limited `0.035em` spacing for Latin only                                                                                                        |

Public Korean display and body roles use only the delivered IBM Plex Sans KR
weights, `400` and `600`. A `500` or `700` declaration on a bilingual title
creates a synthetic Korean weight and is a defect. The English serif may expose
more source weights, but shared title roles still use `600` so locale changes do
not also change emphasis.

The root document declares the configured default language. Any surface whose
language is already known at render time also emits its own `lang` attribute so
the correct display authority is selected before client hydration. JavaScript
may synchronize the document language after navigation, but it is not the first
owner of locale typography.

JetBrains Mono carries digits and Latin only. A Korean label inside a metadata,
count or classmark role (a section name, a form label, "4개 결과") renders in
IBM Plex Sans KR, because mono fallback Hangul reads as artificial tracking.

Adjacent roles must differ by more than size alone. Current classification labels
and any useful classmark remain accessible HTML. A Pillar folio or historical
plate is not required. Decorative media has empty alt only when adjacent text
already supplies its meaning; informative imagery needs a useful alternative.

### Prohibitions

All title and prose tracking is `0`. Negative tracking, broad uppercase labels,
and artificial Korean letter spacing are prohibited — `uppercase` is inert on
Hangul, so any rule combining it with a tracking value produces two different
hierarchies across locales and must not be used on bilingual strings.
`SectionEyebrow` is the only entry point for kickers; hand-rolled eyebrow styling
is a defect. `overflow-wrap` must protect long titles, terms, and URL-like
English strings.

### Delivery

All three families load with `display: swap` and `preload: false`, subset to the
codepoints the publication actually uses. `scripts/build/generate-font-subsets.mjs`
owns that subset; changing publishable copy can change the subset, so the
manifest and the woff2 files are regenerated together.

Technical pages use more mono metadata and tighter vertical grouping. Essays
use a stronger serif cadence, longer intervals, and fewer labels. This contrast
changes rhythm, not typographic identity.

## 4. Global shell

The retained global vocabulary is `.notebook-body`, `.site-chassis`,
`.notebook-header`, `.notebook-main`, and `.notebook-footer-rail`.

- The runtime page maximum is 1440px through `--layout-max-width`; the runtime
  gutter is `clamp(1.25rem, 3.333vw, 3rem)` through `--layout-gutter-x`.
- `--content-shell-max` is `45rem`; the configured reading maximum is 720px.
- `--header-height` is `4.75rem` and becomes `6.25rem` at 1024px and above.
- `--hit-area-min` is `44px`. This local policy is stricter than WCAG 2.2
  2.5.8 Target Size (Minimum), which requires 24 by 24 CSS pixels at level AA;
  meeting 44px is not a claim about that criterion.

The header behaves like a quiet contents rail. Its identity is the author's name, never `HY_TECH_BASE`; 14 Pillars never appears as a global
brand line. Primary navigation, search, locale, and theme controls remain easy
to locate without making the header resemble an application toolbar.

The header's navigation ends with this site's own routes; it carries no link to
another site.

The footer behaves as a colophon: authorship, About, essential contact links,
and unobtrusive privacy settings. Persistent privacy or back-to-top controls
must not overlap content, mobile actions, or the early tab order. After a
privacy decision, the control reduces to a normal footer setting link.

`.notebook-main` supplies consistent page rhythm while each page family owns its
composition. The shell never adds a gradient hero, fixed promotional element,
or technical label to every route.

## 5. Page families

| Family                     | Surfaces                                                | Character                                                                                                  |
| :------------------------- | :------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------- |
| Editorial cover            | Home                                                    | Catalogue structure with the publication's warmest, most authored hierarchy                                |
| Technical index and reader | Posts index, registered Area index and technical detail | Dense, precise, locally hierarchical, and code-capable                                                     |
| Essay index and reader     | Blog index and essay detail                             | Warm, prose-led, spacious, and minimally instrumented                                                      |
| Learning ledger            | TIL index and detail                                    | Chronological by default, concise, and cross-linked by subject                                             |
| Classification             | Categories, Tags, Series                                | Text-first retrieval and ordered exploration, never analytics                                              |
| Search                     | Formal Korean and English pages                         | Focused, URL-addressable retrieval over one canonical corpus                                               |
| Author context             | About landing                                           | Editorial identity and practice, not a portfolio scorecard                                                 |
| Selected work              | Projects index                                          | Authored introduction, restrained work list, optional approved documentary media and a direct About return |
| Author and project reader  | About descendants and project detail                    | Centered authored reading with parent orientation; no automatic technical tree                             |
| Recovery                   | Loading, empty, error, missing media, and 404           | Calm explanation with a clear way forward                                                                  |

### Home editorial cover

At 1440px the home cover uses three unequal columns:

1. A narrow colophon column with the editor note and publication context.
2. A broad current ledger in which the typographic lead is embedded, followed
   by restrained recent entries rather than repeated cards.
3. A narrow reading-path and current-index rail that exposes the three content
   modes without metric counters.

At 390px the semantic order is masthead, editor note, lead, reading paths, then
the current ledger. The first screen contains real writing and a useful route,
not statistics or stacked utility panels. Home is not a latest-only feed;
curated and undated entries are valid.

The cover title role belongs to a selected lead only. Without one, the lead slot
collapses and the authored editor note takes the cover position at page-title
size; an empty-state sentence never takes the cover title. The ledger lists
articles; section landing documents appear as reading paths, not ledger rows.

### Technical-notes index

The technical index is a ruled catalogue or structured shelf. Registered Knowledge Areas, forms and practical views may
organize this surface, but the hierarchy is a local navigation aid rather than
the page's global brand. Titles, type, subject, series, and useful metadata form
scan-friendly rows. Entry and page counts are subordinate bibliography, never
dashboard panels. Date is optional context, not the primary axis.

### Knowledge Area discovery

Area discovery retains the technical index register and exposes the registered
subject label and selected current entries. Editorial form, subject and practical
View remain distinct. An empty valid selection explains its scope and preserves
the path back to Posts, tags or search. An Area is a discovery projection, not
an article's identity or a new global brand.

### Technical reader

At 1440px the preferred composition is a local technical hierarchy, a centered
720px reading column, and a useful table of contents. Code uses
`.product-code-window` and `.code-block-wrapper`, scrolls internally, and never
widens the document. The left hierarchy and right TOC exist only when they help
the article; provenance and technical metadata stay subordinate to the title.

### Essay index and reader

The essay index is an edited flow of title, excerpt, subject and useful date. Selected rights-cleared authored images may form restrained thumbnail list units; text-only entries remain equally useful. Repeated generic card walls and nested panels remain forbidden. The essay reader is a centered warm reading
plane with generous intervals and no technical tree. A technical-style TOC is
not added automatically; only an unusually long essay may receive a quiet
inline contents list when editorially justified.

### TIL and learning logs

TIL is the only date-led index. Year and month anchors, dates, short notes, and
compact code previews create a ledger rather than a social feed. Topic, tag,
related technical note, and search links provide non-date entry paths. The
detail surface is concise and retains context without inheriting the full
technical-reader frame by default.

### Categories, Tags, and Series

Categories are a broad subject index. Tags are a searchable cross-cutting term
index. Series are ordered reading sequences with explicit published and upcoming
positions when known. Scope, sorting, and counts are functional bibliography;
they must use valid controls and cannot become charts, KPI cards, pill clouds,
or a global display of the technical taxonomy.

### Search

`/search/` and `/en/search/` are the only public search UI. The desktop header
renders one localized page link with the same active underline as peer routes;
the mobile menu renders one full-width text link. A modal trigger never appears
beside that link. The page consumes the single `SearchEngine`, bilingual
`search-index.json`, locale rules, and result semantics and owns persistent URL
query/scope state, complete results, and recovery. A selected content-kind or
Knowledge Area or practical-view scope with no text query lists all public documents in that
classification. Idle, scoped, loading, results, empty, and error states preserve
both the field and valid scope. Search-result hierarchy privileges title and
content mode, then excerpt and relevant metadata. The former `SearchModal`
has been removed; no modal or second header search affordance returns.

### About

About is an authored annotation to the publication. It may combine a restrained
portrait or documentary image with biography, selected experience, interests,
projects, and working methods. Capabilities use prose or plain grouped lists;
proficiency bars, percentages, stars, rankings, and other meter semantics are
forbidden. The page introduction leads the DOM and visual reading order; the
portrait, identity, and contact links form one secondary annotation before the
section directory. The About parent owns a single generous macro rhythm inside
the `layout-index-column` measure, while biography, capabilities, experience,
and projects own only their internal spacing.

The About image is the current workspace illustration, which the author kept on
2026-11-04 when withdrawing the portrait-replacement request; it is not presented
as a photograph. Its role, alternative and eligibility follow IF-MEDIA. A
Search-slot approval cannot authorize About or Projects imagery.

### Projects and About readers

Projects uses the `layout-reading-column` measure: breadcrumb and authored
introduction precede the selected-work list, with a direct return to About.
Optional rights-cleared project images remain subordinate to titles and
preserve intrinsic ratio. Absence leaves useful text; invalid explicit inputs
follow the media error contract. About descendants and project details use the
shared prose mechanics in the `about-reader` family. Parent orientation and
authored body remain available at every viewport boundary; no technical tree
is imposed. The common loading, empty, error, media-recovery and accessibility
contracts apply to these families and Area discovery.

### Place display

A reader page shows place only from valid authored fields (LOC-01=B, LOC-02=A):

| Authored           | Display                                                                                     |
| :----------------- | :------------------------------------------------------------------------------------------ |
| `geo` only         | The map with a coordinate link; no invented place name                                      |
| `location` only    | The place name and a localized map-search link the reader clicks; nothing loads before that |
| `location` + `geo` | The name, the map and its coordinate link                                                   |
| neither            | No place UI and no place JSON-LD                                                            |

An authored `location_public: false` withholds both everywhere. Map, link and
JSON-LD use the same public precision (three decimals unless `exact`). A tile
failure keeps the article readable with the link and the visible attribution.
The place block sits after the article body in the reading flow, uses the
metadata role and 44px link targets, and is identical across themes.

### The brand and product register boundary

Every surface carries the same authorial voice, so this boundary is a
difference in emphasis, not a split into branded and unbranded pages. What the
register decides is which instrument a surface may use to help a reader
recognize an entry before opening it.

| Register    | Page families                                                                                    | Reader's posture                     | Recognition instrument                                                                                                                                       |
| :---------- | :----------------------------------------------------------------------------------------------- | :----------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Brand**   | Editorial cover, essay index, essay reader, About, About projects, recovery                      | Being addressed by the publication   | Rights-cleared authored media; no system plate on the cover or reader                                                                                        |
| **Product** | Technical index, technical reader, learning ledger, TIL reader, Categories, Tags, Series, Search | Retrieving, classifying, or scanning | Purpose-specific approved media in named slots; optional non-Search slots may be text-only. Search follows the required representative/exception rule below. |

`src/lib/design/surface-register.ts` supplies the family-to-register labels.
Current producer and renderer contracts own eligibility for each media slot.
Older register-wide image helpers remain a separate usage-audit and cleanup
item; their blanket restriction does not override the Search representative
rule. Surface roots emit `data-surface-register` to describe reading emphasis,
which cannot independently authorize or prohibit an asset. A new affordance
needs its approved slot and consumer contract.

### Recognition instruments and image policy

Current source identity, editorial form/subrole, area/domain, locale and named
surface select media. Prefer valid authored media; a current registered
representative needs semantic, rights and slot evidence. Otherwise an optional
representative slot is text-only. No Pillar ancestry, old path, ten-kind lookup
or global fallback participates in selection.

Home, About and Projects compose authored Markdown and current identity. New
project imagery is evaluated on its present purpose; the About illustration is
kept by the author's 2026-11-04 decision. New generated artwork needs source-reference, rights, semantic,
visual and path-impact review. No inherited 3D raster family, 512×512 source,
encoded byte ceiling or breakpoint plate size is binding without current
justification. Preserve intrinsic ratio and justify delivery budgets against
the actual slot and build constraints.

Home and selected essay/life list units admit rights-cleared authored media.
Reader covers remain authored-only. Search results may show valid authored or
registered entry media with text alternatives. Under the 2026-10-29 SITE master,
each searchable entry requires a valid representative or an authenticated
document/revision exception. Explicit primary-Area then form Search scopes may
supply decorative common art beside visible localized classification; they do
not authorize a global, section or other-surface fallback. Missing eligible
Search media blocks generation. A selected classification summary
is a separate slot. Other compact Notebook rows require their own approved slot
and regression evidence. No arbitrary source path, private payload or generated
substitute is authorized by this design.

An absent optional representative is a text-only outcome with no broken icon,
ghost alt text or empty image box. Explicit/required invalid input, unsafe
containment and required transform failures are errors, not silently hidden
text-only success. Runtime recovery preserves titles, links and reading order
while reporting the failed resource. Valid authored inline images remain content.
Decorative media has empty alt with adjacent accessible identity; informative
authored media carries its own meaningful alternative.
Source resolution and presentation remain separate typed contracts.
ThumbnailSource owns the source file and intrinsic dimensions; ResolvedThumbnail
owns the chosen and remaining candidates; ThumbnailPresentation owns slot,
breakpoint and theme. Neither a resolver nor a renderer widens the other's
contract. Every named slot, including Home, collections, related content and OG,
needs current sizing/delivery evidence or explicit N/A. Search rows show at most
one eligible current representative. Source dimensions and display sizes follow
the actual image and slot, never a historical taxonomy count or cover size.

The registry addresses delivered artifacts and the catalogue reviewed sources.
Keep one current mapping owner and verify actual delivery. Media stays quieter
than titles in both themes. Visual review remains necessary for new semantic
claims. Retired media aliases receive ordinary 404 after actual reference and
transitive-consumer review; source-referenced bytes are not removed by filename.

Renderer, registry and pinning-test changes live with the site source and its
tests; this target document never claims those changes already ran.

## 6. Shared primitives and purpose-built surfaces

Shared primitives establish consistent material and behavior; they do not
decide a page's information architecture.

| Retained primitive                                                  | Boundary                                                                                                                                                                                                                                           |
| :------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SurfaceShell` and `.family-shell*`                                 | Low-level semantic wrappers only. They may provide family context, never the final composition or a universal page identity.                                                                                                                       |
| `.shell-frame`, `.shell-rail`                                       | Flat containment and quiet rails. Use only where a boundary improves comprehension; never nest them into card-on-card chrome.                                                                                                                      |
| `.reading-surface`, `.parchment-band`                               | Long-form and editorial material planes. They do not make every page an essay surface.                                                                                                                                                             |
| `.product-code-window`, `.code-block-wrapper`                       | Stable code treatment shared wherever code occurs.                                                                                                                                                                                                 |
| `.editorial-callout`                                                | Sparse editorial emphasis, not a general card style.                                                                                                                                                                                               |
| `.notebook-prose`, `.prose-bilingual`                               | Shared readable prose mechanics across languages; page families still own title, metadata, rails, and TOC behavior.                                                                                                                                |
| `SectionEyebrow`, `.notebook-brand-kicker`, `.notebook-brand-title` | `SectionEyebrow` is the sole component entry point for quiet global identity and local editorial labels. Its polymorphic element preserves the correct heading, paragraph, or inline semantics; it never becomes a repeated uppercase eyebrow bar. |
| `LocalizedDate`                                                     | Shared semantic `<time>` rendering for article and list dates. It preserves a stable static fallback and does not own page-specific metadata layout.                                                                                               |
| `CatalogueThumbnail`                                                | Renders resolved current media with intrinsic ratio and the appropriate text alternative. Current producer contracts own slot eligibility and precedence.                                                                                          |
| `ContentTypeMark`                                                   | A compact HTML classmark for mixed-content metadata. It is never a raster thumbnail, badge, second title, or authorization for per-row media.                                                                                                      |
| `.notebook-chip`                                                    | A small functional filter or compact state only. It is not breadcrumb, article taxonomy, sequence navigation, pagination, About annotation, or primary navigation, and cannot form decorative pill walls.                                          |
| `.notebook-control-group`                                           | A small, semantically coherent group of global or filtering controls.                                                                                                                                                                              |
| `.hit-area-standard`, `.hit-area-extend`                            | Existing means of separating compact visual size from the 44px interaction target.                                                                                                                                                                 |
| `.focus-ring`                                                       | The publication's single focus treatment. Use it wherever a control takes focus; only a deliberate ring-offset case may spell the utilities out inline.                                                                                            |
| `.recovery-link`                                                    | Link treatment for recovery routes inside empty states. It owns the affordance, not the empty state's copy or route choice, which each surface still decides.                                                                                      |
| `resolveSectionLabel`                                               | Single localized name per reading mode. Surfaces must not re-declare a section label map.                                                                                                                                                          |
| `.series-spine`, `.scrollbar-thin`                                  | Purpose-specific sequence and overflow helpers, not general decoration.                                                                                                                                                                            |

Orientation and sequence chrome is flat by default. Breadcrumbs use one ruled
rail; article metadata uses labelled text links; previous/next and Series
navigation use open text rows; pagination uses one neutral ruled rail; About
annotations remain textual. These surfaces keep 44px interaction targets and
visible focus without adding family panels, rounded cards, background fills,
decorative dividers, or active pills. The reader should encounter the writing
before noticing its controls.

`ArchiveSurface` is a transitional implementation wrapper, not a final shared
surface or design primitive. Technical indexes, essay indexes, and TIL timelines
require purpose-built compositions. A shared index orchestrator may prepare
content and pagination, but it cannot impose one visual archive on all modes.

Likewise, a shared article renderer may retain prose, media, metadata, and code
mechanics, while technical, essay, and TIL readers own different rails, titles,
TOC rules, and density. Repeated entry components are rows or list units, not a
license for card walls. Taxonomy controls may retain URL-backed scope and sort
behavior only with native or complete accessible semantics. Search has one
formal page per locale and one page-link affordance in each header/menu.

`ClassificationIndexHeader` owns only the heading hierarchy repeated by
Categories, Tags, and Series landings: kicker, title, explanation, and count.
Each classification surface continues to own its query state, result model,
sorting behavior, empty state, and responsive result composition.

## 7. Loading, empty, error, 404, and missing-image states

State treatment is part of the page family and uses the same type, tokens, and
reading order as the surrounding surface.

| State                                           | Contract                                                                                                                                                                                                                                                                                                           |
| :---------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading                                         | Reserve the final layout's space and announce meaningful async status without a busy dashboard skeleton. Shimmer and reveal motion stop under reduced motion.                                                                                                                                                      |
| Empty                                           | Name the scope and explain why it is empty. Offer one relevant reset, broader scope, search, or primary route; do not fill the state with promotional cards.                                                                                                                                                       |
| Search idle / loading / results / empty / error | Preserve the query, announce result changes, keep the field operable, and provide a direct next action.                                                                                                                                                                                                            |
| Error                                           | Preserve readable shell and context, state what can be retried, and offer a safe route when retry is unavailable.                                                                                                                                                                                                  |
| 404                                             | Provide the formal search entry, three primary reading paths, and a small current-writing selection. It is a recovery index, not a theatrical error hero.                                                                                                                                                          |
| Missing image                                   | An absent optional representative is text-only. Explicit/required invalid input and required processing failures fail the build. A runtime resource failure preserves accessible title/link/reading order and useful alternatives without a broken icon, empty box, replacement art or unconditional Pillar folio. |
| Long title or term                              | Wrap without clipping, overlap, one-character columns, or page overflow in either language.                                                                                                                                                                                                                        |
| Long code or table                              | Keep overflow inside a keyboard-focusable region. The copy control remains visible on coarse pointers and has an accessible name.                                                                                                                                                                                  |

Hidden controls are not focusable. Fixed utilities cannot obscure content or
mobile actions. Image failure cannot change the essential reading order.

## 8. Responsive contract at 320, 390, 768, 1024, and 1440

| Viewport | Layout contract                                                                                                                                                                                                                   |
| :------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1440px   | Full editorial rhythm. Home uses its three unequal columns. A technical reader may use local hierarchy + 720px prose + TOC. Essay reading remains approximately 720px rather than expanding to fill space.                        |
| 1024px   | No page uses three compressed reading columns. Technical detail becomes at most hierarchy + prose; TOC moves to an inline disclosure or drawer. Secondary home and taxonomy rails move without preceding the primary content.     |
| 768px    | Reading is a single primary flow. Sticky side rails become inline navigation or accessible disclosures. Two-up arrangements survive only when both items remain useful and readable.                                              |
| 390px    | One column, with the home order fixed to masthead → editor note → lead → reading paths → ledger. The runtime gutter never falls below `1.25rem`; 44px targets remain intact; the first view contains content rather than metrics. |
| 320px    | The same one-column order holds with current slot sizing and intrinsic ratio. Labels wrap without shrinking into one-character columns, and all controls retain a non-overlapping 44px target.                                    |

Across all five widths:

- Header controls collapse without overlapping, wrapping into an accidental
  toolbar, or hiding search, locale, or theme access.
- Page-level horizontal overflow is prohibited. Only code, wide tables, and
  explicit data regions may scroll internally.
- Reading order in the DOM matches the meaningful visual order.
- Images never determine layout viability; text-first fallbacks retain the
  composition.
- Long Korean titles, long English strings, taxonomy terms, breadcrumbs, and
  code are explicit responsive cases.

## 9. Light and dark symmetry

Light and dark are equal expressions of the same semantic system.

- Light uses warm paper and parchment values; dark uses deep warm-neutral
  notebook values in the Product-Dark family, with a warm reading surface one
  step above the canvas. Dark is not a naive inversion or a cold dashboard
  skin, and no navy or slate canvas sits beside the warm reading plane.
- Layout, type scale, hierarchy, control affordance, state meaning, and image
  policy remain identical across themes.
- Semantic token pairs, rather than component-local color overrides, carry the
  theme change.
- `product-dark` code treatment remains stable in both themes so syntax and
  controls do not shift meaning.
- Muted text, taxonomy controls, borders, active states, and focus rings must be
  checked independently in both themes; passing in light does not imply passing
  in dark.

## 10. Keyboard, focus, contrast, and reduced motion

- Each page exposes meaningful `header`, `nav`, `main`, `article`, `aside`, and
  `footer` landmarks as appropriate, with a visible-on-focus skip link.
- The keyboard order follows the reading order: global identity and navigation,
  search/locale/theme, page navigation, main content, then footer.
- Mobile menus support keyboard opening, contained focus, Escape dismissal,
  and focus restoration to the exact trigger. The open menu covers the
  viewport and holds its own visible, focusable close control; Escape is not
  the only exit. Search follows normal link and
  document order. If the transition audit finds a still-active modal invocation,
  its labelled-dialog, focus-containment, Escape, and focus-return behavior must
  stay green until a separate disposition is approved.
- Taxonomy scope and sorting use native links, buttons, fields, or a complete
  ARIA pattern. Invalid `tablist` children, missing labels, and broken
  `aria-controls` references are release blockers.
- Focus indicators use `--ring`, remain visible in both themes, are not clipped,
  and meet at least 3:1 contrast against adjacent colors.
- Body and essential small text meet WCAG AA 4.5:1 contrast. Large text and UI
  boundaries meet the applicable 3:1 requirement. Color is never the only state
  cue.
- Interactive targets expose at least a 44 by 44 CSS-pixel hit area. Compact
  chips may remain visually small only through `.hit-area-extend` or an
  equivalent non-overlapping target.
- Scrollable code, tables, and constrained result regions are keyboard
  reachable and visibly focusable.
- At 200% zoom the same tasks remain available without two-dimensional page
  scrolling.
- The root document language matches Korean or English content, and controls
  have localized accessible names.
- Under `prefers-reduced-motion: reduce`, smooth scrolling, drawer travel,
  accordion animation, and `.obsidian-reveal` are removed or reduced to an
  immediate state change. No task depends on motion.

## 11. Legacy CSS and component replacement map

| Current or legacy item                                                                    | Disposition                                                                                | Design replacement                                                                                                                                                  |
| :---------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Global `HY_TECH_BASE` wording                                                             | Retired; absent from source on 2026-11-04                                                  | Author identity in the global header; Notebook and technical context receive local plain-text labels                                                                |
| Global 14 Pillars identity                                                                | Retire globally                                                                            | Local technical taxonomy within the Posts index and technical reader                                                                                                |
| `ArchiveSurface` as the collection model                                                  | Removed from source                                                                        | Purpose-built technical index, essay index, and TIL timeline compositions                                                                                           |
| One shared index composition                                                              | Retain data orchestration only                                                             | Each content mode owns its hierarchy, list unit, metadata, and responsive order                                                                                     |
| One shared article composition                                                            | Retain prose/media mechanics only                                                          | Technical, essay, and TIL readers own their rail, TOC, title, and density contracts                                                                                 |
| About proficiency meter in `AboutMeSkills`                                                | Meter semantics removed; component renders plain groups                                    | Plain capability groups, working methods, selected experience, and narrative evidence                                                                               |
| `Entries` / `Page` metric rails and `DiscoveryBarChart` dominance                         | `DiscoveryBarChart` removed; keep metric rails demoted                                     | Ruled textual indexes, counts as bibliography, and direct browse controls                                                                                           |
| Fixed `Privacy Review` utility                                                            | Done: a footer button (`AnalyticsRuntime`) opens the consent panel as an on-demand overlay | Initial consent surface when necessary, then a normal footer settings link                                                                                          |
| `.glass`, `.glass-hover`                                                                  | Removed on 2026-11-04 with their tokens and `glassHoverVariants`; do not reintroduce       | Flat semantic surfaces and hairline boundaries                                                                                                                      |
| `.surface-panel`, `.surface-card`, `.surface-interactive`                                 | Compatibility utilities, not core page vocabulary                                          | Purposeful `.shell-frame`, `.shell-rail`, semantic controls, and page-family compositions                                                                           |
| `.obsidian-panel`, `.obsidian-interactive`, `.obsidian-reveal`                            | Compatibility utilities; migrate and constrain                                             | Semantic panel/control tokens; no route identity or default reveal motion                                                                                           |
| `.bg-dot-pattern`, `--notebook-grid`, `--notebook-spine`, `--page-wash`, `--page-overlay` | Retire visually                                                                            | Flat canvas, spacing, type, and hairlines                                                                                                                           |
| `.archive-*` CSS and Chirpy shell assumptions                                             | Do not reintroduce                                                                         | Existing `.notebook-*`, `.family-shell*`, and purpose-built surface contracts                                                                                       |
| Broad `.notebook-chip` use                                                                | Constrain                                                                                  | Chips only for compact metadata or a small functional filter set; text links and ruled lists elsewhere                                                              |
| `EntryCard` thumbnail-slot list unit                                                      | Removed                                                                                    | Retire the generic thumbnail-card pattern; retain ruled rows and approved sourced Search/selected essay slots with their rights, provenance and missing-media rules |
| `HeaderTools`, `SearchModal`, and `FeaturedEssay`                                         | `SearchModal` removed; `HeaderTools` and `FeaturedEssay` in use                            | Keep `HeaderTools` (header tools rail) and `FeaturedEssay` (Home lead); the header exposes one Search page link                                                     |

Migration may keep a compatibility class temporarily, but new work cannot make
it a public design primitive. The site source and its tests own the affected
files, sequence, and checks.

## 12. Visual prohibitions

- SaaS landing-page composition, marketing hero language, conversion funnels,
  and promotional calls to action
- Developer portfolio templates, skill scoreboards, and self-promotional card
  grids
- Medium or Dev.to imitation and generic feed presentation
- Repeated cards, nested cards, dashboard metrics, analytics charts, and KPI
  rails as page hierarchy
- Gradient heroes, glow washes, glassmorphism, decorative dot grids, heavy
  shadows, and ornamental notebook effects
- Excessive pills, badge clouds, repeated uppercase eyebrows, and emoji-led
  navigation
- Decorative hero photography, stock illustration or arbitrary image walls. Sourced per-result Search imagery and selected authored essay imagery are purpose-specific exceptions; missing media never requires replacement art. Other Notebook row changes need their own approved slot and tests.
- Jekyll/Chirpy visual language, archive chrome, and legacy sidebar mimicry
- 14 Pillars or any technical-only phrase used as global brand identity
- Automatic technical sidebars or TOCs imposed on essay reading
- Cold dashboard styling in dark mode or theme-specific hierarchy changes
- Fixed overlays that obstruct content, compete with navigation, or remain in
  the tab order while hidden
- Any visual treatment that assumes GitHub Pages provides server-side redirect
  behavior

## 13. Rendering, projection and delivery structure

### Static build

The site is a Next.js App Router static export (`output: "export"`,
`trailingSlash`). There is no runtime server, redirect service, default server
image optimizer or hosted search backend. View counts, likes and the contact form
call an optional Cloudflare Worker from the browser; each page is complete without
it, and an empty `[engagement]` setting ships none of the three. The Worker is
deployed separately, under the operations runbook RUN-0023.

| Step       | Input                                                                                             | Output                                                                                             |
| :--------- | :------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------- |
| Preflight  | `content/**` and layered `config/**` TOML (`_default` base; `production`/`development` overrides) | Route map, search index, taxonomy, SEO and OG data in `src/generated/` and `public/`               |
| Next build | Generated data and article bodies                                                                 | Static HTML, CSS and JS in `out`                                                                   |
| Delivery   | Source SHA dispatched to the public Pages builder                                                 | The deployed site; deploy runbook RUN-0003 in the [operations stage](docs/05.operations/README.md) |

The build never writes `content/`. `npm run verify:route-map`
rejects a route map that disagrees with its content. The build wrapper resolves
every contributing source note the post records before isolating build inputs and gives the
renderer only a projection of source stages and SHA-256 values, never private
note bodies; an invalid reference or unsafe symlink fails it. The renderer shows
authored review dates, corrections and projected maturity; contributor paths and
hashes are neither displayed nor searchable.

### Canonical projection

One projection feeds every link, anchor, search result, taxonomy and series
entry, locale alternative, OG image and sitemap row.

- Entries project to `/posts/entries/<source.slug>/` and area discovery to
  `/posts/areas/<registered-area-slug>/`, with `/en` for English. An article
  path carries no area, so reclassification never changes its address.
- Present ASCII slugs, locale-level uniqueness and projection collisions are
  validated before output. Counts are observations, never caps.
- A source `url` in either recorded form and current relative source
  references are build-only locators to a selected source identity. Source
  aliases, Git history and Pillar lookup are never consulted.
- Only a real translation of the same authored bundle is a locale alternative.
  A document without an English edition has no English route.
- A well-formed reference without a selected target or valid anchor keeps its
  authored label with a localized unavailable cue and no href. Unsafe or
  ambiguous identity fails the build.
- Retired roots return the ordinary 404 page with search and reading paths and
  no redirect, stub, noindex handoff, meta-refresh or service-worker handoff.

### Markdown rendering

Authored Markdown is parsed first. Authored HTML nodes render as literal text
and never execute anchors, images or embeds. Supported figure, image, YouTube,
wikilink and callout forms become typed, validated nodes only outside code, inline code,
math and authored HTML: a figure source goes through the contained image
resolver, caption, title and alternative stay text, and YouTube accepts only an
11-character ID with fixed safe iframe properties. Unknown or unsafe arguments
fail the build. Shiki, KaTeX and callout structures are trusted; any other raw
HTML fails before stringify, which runs with dangerous HTML disabled. Rendering
and asset collection read the same prepared tree, so a literal example selects
no asset.

### Search, comments and analytics

Search runs in the browser: the single `SearchEngine` reads the generated
bilingual `search-index.json`. Search media follows valid authored media, then an
approved exact registration, then a primary-Area scope, then a form scope; a
result without eligible media fails generation. Comments come from GitHub
Discussions through Giscus when a page sets `showComments`. Analytics and
advertising IDs exist only in the production configuration and load through
`AnalyticsRuntime`, whose consent panel opens from the footer. Neither script
loads until the reader chooses Allow; an undecided reader counts as denied, and
development builds never load ads.

## Business site (interim)

The business site at `https://buenhyden.pages.dev/` lives in this repository
for an interim period, until it moves to its own private repository. This
document does not govern it; its design rules are recorded in the
[business site data pack](docs/90.references/03.data/0001-business-site-product-design/README.md).

## Document boundary

- This document owns visual language, tokens, layout, component boundaries,
  states, responsive behavior, theme symmetry, accessibility design, and the
  rendering, projection and delivery structure in section 13.
- `PRODUCT.md` owns purpose, readers, content modes, route roles, product
  outcomes, and non-goals.
- Stage 01 Requirements owns durable publication
  requirements. Current implementation and visual proof live in `src/**`,
  `scripts/**`, `tests/**`, and `images/**`; this document deliberately
  does not duplicate them.

### Renewal contract application

The completed renewal specification replaced historical route, active Pillar and
inherited media rules. Sections 5 and 13 state the accepted routing, projection,
rendering and media decisions, and `PRODUCT.md` states the publication identity;
the prior runtime is not retained as a competing active target. Existing tokens, bilingual typography, 44px targets, reduced motion,
optional-media absence, explicit media errors, responsive reading and image rights remain current requirements. Visual constants need current whole-screen evidence; previous examples are not acceptance.
No screenshot or source-side test alone constitutes human visual acceptance.

These values and behaviors state the current design contract. Candidate-specific
source inspection, browser observations, failures and acceptance decisions belong
to the owning Task; a listed token or breakpoint is not a measured PASS.
