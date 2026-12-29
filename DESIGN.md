---
name: buenhyden-editorial-v3
description: Visual, typographic, parallax, accessibility, and CLS skin contract for Buenhyden's renewed bilingual personal blog consuming @buenhyden/design-system.
north_star: Personal 35mm Editorial Archive with Learning Notebook
---

# Design Specification: Buenhyden Editorial Blog (v3)

> **Authority boundary**: `DESIGN.md` owns visual tokens, typography, motion/parallax,
> responsive focal layout, visual chrome, and CLS container rules. Product scope,
> canonical routes, SEO/AEO metadata, and advertising/privacy policy live in
> [PRODUCT.md](PRODUCT.md).

## 1. Design North Star & Design System Package

All shared visual tokens, layout primitives, editorial cards, parallax stages,
floating navigation, command palette, and footer chrome are consumed from the
`@buenhyden/design-system` package from GitHub Packages:

- Package: `@buenhyden/design-system` and `@buenhyden/design-tokens` `3.16.4` (consumption and update guide: `GDE-0001` via [docs/05.operations/README.md](docs/05.operations/README.md))
- Active stylesheets mounted in `src/app/globals.css` (with `@source "../../node_modules/@buenhyden/design-system/dist"`):
  - `@buenhyden/design-tokens/css/typography-maruburi.css` (`MaruBuri` 400/600 + optical Latin `Newsreader` headings)
  - `@buenhyden/design-tokens/css/tailwind-theme.css` (canonical Tailwind v4 `@custom-variant dark`, `@theme inline` `--nb-*` semantic/surface/ink/category/status token mapping, and `[data-density="compact"]`)
  - `@buenhyden/design-tokens/css/themes/blog.css` (35mm daylight paper & midnight film skin, `[data-skin="blog"]`)
  - `@buenhyden/design-system/styles/site-base.css` (page defaults: canvas and ink colors, sans font, `overflow-x: clip`, focus ring, and the scroll offset under the floating navigation)
  - `@buenhyden/design-system/styles/parallax-motion.css` (3-plane opposing pointer parallax, scroll-driven inline fade, native `<dialog>`/`popover`, and reduced-motion guards)
  - `@buenhyden/design-system/styles/prose.css` (`.ds-prose`, `.reader-article-prose`, `[data-reader-size]` scale, and Shiki `--shiki-light`/`--shiki-dark` code blocks)
  - `@buenhyden/design-system/styles/print-reader.css` (clean article printing)
- `src/app/globals.css` holds only these imports. `npm run lint` runs `hy-ds-guard`, which refuses raw controls, color literals, and arbitrary size values in `src/`.
- Small text that the site styles uses the ink tokens (`text-ink`, `text-ink-secondary`, `text-ink-muted`). There, accent and category colors mark only icons, borders, and soft backgrounds, because their light values do not all reach 4.5:1. Links in article bodies follow the same rule: `prose.css` gives the text the ink color and only the underline the category color.

## 2. Typography & Reading Accessibility

- **Headings**: `MaruBuri` (400 / 600) paired with optical Latin `Newsreader` via `typography-maruburi.css`, with host `<head>` font preconnects, inline `MARUBURI_FONT_FACE_CSS` WOFF2 `@font-face`, `PRETENDARD_CDN_STYLESHEET_URL` with its `PRETENDARD_CDN_STYLESHEET_INTEGRITY`, and `LATIN_MONO_CDN_STYLESHEET_URL` imported from `@buenhyden/design-system/core/fonts` in `src/app/layout.tsx`.
- **Prose & UI**: `Pretendard Variable` dynamic subset (`15px–18px`, chosen in `ReadingToolbar`, applied by `[data-reader-size="sm|md|lg|xl"] .ds-prose` from `prose.css`, persisted in `localStorage`). `ArticleProse` renders every Markdown body at the `68ch` reading width, and adds copy buttons to code blocks and enlargement to pictures.
- **Companion Metadata Slips & Code**: `JetBrains Mono` at `>= 12px` meeting WCAG AA contrast in both daylight (`data-color-mode="light"`) and midnight (`data-color-mode="dark"`) themes. Only code, numbers, codes and tool names use it; labels, links and headings in a human language use the sans font, because the wide mono space pulls Korean words apart.
- **Dual-Theme Code Highlighting**: Build-time `shiki` (`github-light` / `github-dark`) rendered through `rehype-sanitize` with CSS custom properties (`--shiki-light`, `--shiki-dark`) styled by `@buenhyden/design-system/styles/prose.css`.
- **Color Scheme & Focus**: Single `<meta name="color-scheme" content="light dark">` emitted via Next.js `viewport.colorScheme` in `src/app/layout.tsx`, synced post-hydration by `WebThemeProvider` (`syncColorSchemeMeta`, reverting to `"light dark"` when matching OS preference) and matched via `[data-color-mode]` in `themes/blog.css`; browser `themeColor` from the `canvas` values of `THEME_SKIN_TOKENS.blog`; visible `2px solid var(--nb-accent)` `:focus-visible` outlines from `site-base.css`, single top-level `<main id="main-content">` landmark (`CanonicalShell`), and localized `aria-label` props (`inputAriaLabel`, `closeLabel`, `removeRecentLabel`) on `CommandPaletteModal` and carousel arrows.

## 3. 3-Plane 2.5D Parallax Hero & Responsive Focal Contract

- **3-Plane Scroll Motion (`src/components/HomeLandingView.tsx` + `parallax-motion.css`)**:
  - `.ds-plane` layers with `data-depth` 0, 1 and 2 translate via GPU-composited `scale()` + `translate3d()` with opposing fine-pointer depth parallax (`--mx` / `--my`) and `--p` (`0..1`) scroll progress, disabled automatically under `prefers-reduced-motion: reduce` (the copy panel stays at full opacity). Plane 0 uses `lcpPriority` (`fetchPriority="high"`), while Planes 1–2 load with `eager` without LCP priority contention.
  - Editorial restraint above the fold: no `< 13px` eyebrow kicker, no bottom hero stat/meta strip, and no low-contrast scroll-cue overlay so the MaruBuri title, copy, CTA, and 3-plane imagery hold clean WCAG contrast.
  - Primary hero CTA (`ActionButton` `size="md"` with `whitespace-nowrap`) enforces single-line geometry (`height <= 52px`) across mobile (`375px`), tablet (`768px`), and desktop (`1440px`), while `HomeLandingView` sets `focalClassName` (`object-[70%_56%]` on phones) on all three planes, keeping the timber window jamb and distant ridges in frame.
- **Home Order**: cover and story link, topics, one featured entry, series, six picked entries, then featured projects with one line of links to About and Skills. A section without content is left out. Below `md` three picked entries show; the link beside the heading leads to the rest. Sections stand 56px apart, and the projects 80px, because the reading ends there. `homeEntries` (`src/lib/home.ts`) picks the entries. Headings and cards keep 24px to what follows, and a link to a whole list stands beside its heading.
  - The featured entry is one wide card: from `md`, five columns of picture and seven of text. The picked entries stand in three columns from `lg`. A series is one `SeriesCard` (`src/components/SeriesIntro.tsx`) with its first three parts and links to the first and to all parts; two or more series stand in two columns, and a journey adds a `RouteMap` of its `waypoints`.
- **Topic Portals & Off-Screen Rendering**:
  - The section appears once three topics have entries, and shows only those topics. Each card renders dual light/dark imagery (two `<img>` nodes, automatically subscribed to `useDesignSystemTheme()` with `warmOppositeLayersOnToggle`) with `daily` mug focal alignment via `PortalWindowCardItem.focalClassName="object-[78%_55%]"` and zero broken images.
  - On mobile touch viewports (`< 640px`), `PortalWindowCarousel` natively hides side arrow buttons (`hidden sm:inline-flex`) so cards (`w-[min(17.5rem,86%)] sm:w-[18.25rem]`) snap-scroll cleanly without clipping copy while hinting the adjacent slide.
  - Below-the-fold sections use `.nb-cv-auto` (`content-visibility: auto; contain-intrinsic-size`) to reduce initial main-thread rendering cost without CLS.

- **Story (`src/components/StoryView.tsx`, `/[locale]/story/`)**:
  - Six scenes of three planes in the order house, desk, workshop, sea, room, terrace. The blog supplies pictures, focal points and copy; `ParallaxStory` owns every movement. The camera moves forward only: through a window, past a pillar or through a pair of doors.
  - Copy stands on a calm part of the picture (sky or wall) without a shadow or a box behind it, and passes 4.5:1 by day and night at 375px, 768px and 1440px. On portrait screens it moves to the top left, into the sky or onto the wall.
  - The home page keeps its cover and links to the story with one line of text directly below it.
  - The menu is hidden over the opening frame and returns with the scroll. With reduced motion, without JavaScript and in print the scenes are stacked as stills.

## 4. Navigation, Chrome & Theme Continuity

- **3-Zone Floating Navigation (`FloatingNav`)**:
  - Brand anchor (`buenhyden`) -> `/[locale]/` (routed through Next.js `<Link>` via `<NextDesignSystemAdapter>`)
  - Umbrella groups: `기록 ▾` (All Archive + 6 topic portals) and `소개 ▾` (About, Experiences, Projects, Skills). Here and in the footer the topics with entries come first. A topic without entries shows no count.
  - Right controls: `🔍 ⌘K` (`CommandPaletteModal`), `🌐 KO/EN` locale switcher, fixed-width `☀️/🌙` theme toggle, reading progress hairline on `/[locale]/entries/[slug]/`, and skip-to-content link.
- **Card to Page**: `<NextDesignSystemAdapter hasPageTransitions>` carries the picture and title of a card into the header of the entry it opens (`transitionId` is the slug, once per page). With reduced motion or without browser support the page changes at once.
- **Before-Paint Theme Hydration & Cross-Tab Sync**: `createThemeBootstrapScript({ storageKey: "buenhyden-spatial-theme", skin: "blog" })` from `@buenhyden/design-system/core/theme-bootstrap` sets `data-color-mode`, `data-skin`, and `documentElement.style.colorScheme` before first paint without mutating `<meta name="color-scheme">`; `BlogShell.tsx` delegates OS `matchMedia`, cross-tab `storage`, `<meta name="color-scheme">` syncing, and opposite-theme image warming to `<WebThemeProvider storageKey="buenhyden-spatial-theme" skin="blog" followSystem syncColorSchemeMeta warmOppositeLayersOnToggle>`.
- **Footer (`SiteFooter`)**: The brand with two groups of links (archive, about), and a personal colophon with the feeds, the sitemap and the privacy notice; `businessInfo` strictly omitted.

## 5. Visual Media & 35mm Film Aesthetic

- Only lightweight locally converted `.avif` / `.webp` derivatives live under `public/images/{parallax,thumbnails,content,external,og}/`, indexed into `src/generated/image-manifest.json` by `scripts/media/build-content-media.mjs`. The story pictures (`public/images/parallax/story/`) have their own `src/generated/story-manifest.json`, so that other pages do not carry it.
- An entry card (`src/components/EntryCard.tsx`) shows the `cover` of the entry. Without one it draws a `ProceduralPlane`: the topic gives the color and the slug the pattern, so an entry looks the same on every page. A part of a series carries its place, such as `1/4`, on the picture.
- Zero raw master files, zero Git LFS dependencies, and zero broken `<img>` tags in static output.

## 6. Visual Reader Postures (`DRP`) & CLS Container Guards

- Visual layout posture per topic is governed by `config/taxonomy/rendering-profiles.json` (`TOPIC_PROFILE_POLICY`, code `DRP`):
  - `daily` -> `essay` (allowed: `essay`, `photo-journal`)
  - `travel` -> `photo-journal` (allowed: `photo-journal`, `essay`) — lazily mounts `TravelMaps` via `next/dynamic({ ssr: false })` only when `waypoints` exist
  - `learning` -> `study-note` (allowed: `study-note`, `essay`)
  - `tech` -> `tech-spec` (allowed: `tech-spec`, `study-note`)
  - `making` -> `build-log` (allowed: `build-log`, `tech-spec`, `photo-journal`)
  - `culture` -> `critique` (allowed: `critique`, `essay`)
- An entry shows its `keyPoints` (one to three lines) before the body and its `topicBlock` (the data of `TopicBlock`) after the first section, or after the body when there is one section. An entry without them has no box. After Prev/Next come the two latest entries of the same topic outside its series. The table of contents and the font size control keep their place.
- **Archive**: one switch chooses entries, series or tags. Entries stand in three columns from `lg`, nine to a page. The row of topics leaves once a topic is chosen; a link back to all entries stands above the title and the filter of the topic takes its place: season, region, format, field, phase or medium. Only topics and values with entries show. A topic without entries says so and links to all entries; it shows no switch, search, sort order or count. A chosen tag is one chip the reader can take away. A series card lists every part, and `TagIndex` lists the tags by letter.
- **Profile hubs**: every project card is a `ProjectCard` (`src/components/ProjectCard.tsx`), here and on the home page. Projects stand in three columns from `lg`, six to a page, under a search field and chips for the domain, the end year and the visibility; the featured ones lead the unfiltered page in two columns. Skills stand in three columns with their counts of projects and entries. About ends with the turning points: the career in one `ChronicleTimeline`, latest end first, then a link to the whole career. The career stands in groups by the year of the end, the running work first; from `lg` a sticky column beside it holds the jump to a year and the counts per track, and below that the jump folds above the list.
- `<BlogEditorialAdSlot />` reserves explicit `min-height` containers (`160px` footer/feed, `250px` sidebar) so optional AdSense or editorial series fallback causes zero Cumulative Layout Shift (CLS). See [PRODUCT.md](PRODUCT.md#4-production-seo-aeo--advertising-policy) for consent, privacy, and advertising policy.
