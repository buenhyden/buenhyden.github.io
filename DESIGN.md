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

## 1. Design North Star & Vendored Design System

All shared visual tokens, layout primitives, editorial cards, parallax stages,
floating navigation, command palette, and footer chrome are consumed from the
vendored local package:

- Package: `"@buenhyden/design-system": "file:./vendor/design-system"` (consumption and update guide: `GDE-0001` via [docs/05.operations/README.md](docs/05.operations/README.md))
- Active stylesheets mounted in `src/app/globals.css` (with `@source "../../vendor/design-system/dist"`):
  - `@buenhyden/design-system/styles/typography-maruburi.css` (`MaruBuri` 400/600 + optical Latin `Newsreader` headings)
  - `@buenhyden/design-system/styles/themes/blog.css` (35mm daylight paper & midnight film skin, `[data-skin="blog"]`)
  - `@buenhyden/design-system/styles/parallax-motion.css` (3-plane opposing pointer parallax, reading hairline, scroll-driven inline fade, native `<dialog>`/`popover`, and reduced-motion guards)
  - `@buenhyden/design-system/styles/print-reader.css` (clean article printing)

## 2. Typography & Reading Accessibility

- **Headings**: `MaruBuri` (400 / 600) paired with optical Latin `Newsreader` via `typography-maruburi.css`, with host `<link rel="preconnect">` + `<link rel="stylesheet">` tags in `src/app/layout.tsx` (`hangeul.pstatic.net/maruburi/maruburi.css`, `pretendardvariable-dynamic-subset.min.css`, and Google Fonts `Newsreader` / `JetBrains Mono`).
- **Prose & UI**: `Pretendard Variable` dynamic subset (`15px–19px` scalable via `.reader-article-prose[data-reader-size="sm|md|lg|xl"]` persisted in `localStorage`).
- **Companion Metadata Slips & Code**: `JetBrains Mono` at `>= 12px` meeting WCAG AA contrast in both daylight (`data-theme="light"`) and midnight (`data-theme="dark"`) themes.
- **Dual-Theme Code Highlighting**: Build-time `shiki` (`github-light` / `github-dark`) rendered through `rehype-sanitize` with CSS custom properties (`--shiki-light`, `--shiki-dark`).
- **Color Scheme & Focus**: Single `<meta name="color-scheme" content="light dark">` emitted via Next.js `viewport.colorScheme` in `src/app/layout.tsx`, synced dynamically on explicit theme override (reverting to `"light dark"` when matching OS preference) and matched via `:has(> head > meta[name="color-scheme"])` + `[data-theme]` in `src/app/globals.css`; visible `2px solid var(--nb-accent)` `:focus-visible` outlines, single top-level `<main id="main-content">` landmark (`CanonicalShell`), and accessible `aria-label` attributes on interactive controls including `CommandPaletteModal` search input and carousel arrows.

## 3. 3-Plane 2.5D Parallax Hero & Responsive Focal Contract

- **3-Plane Scroll Motion (`src/components/HomeLandingView.tsx` + `parallax-motion.css` + `src/app/globals.css`)**:
  - `.nb-hero-plane-0`, `.nb-hero-plane-1`, and `.nb-hero-plane-2` translate via GPU-composited `scale()` + `translate3d()` with opposing fine-pointer depth parallax (`--mx` / `--my`) and `--p` (`0..1`) scroll progress, disabled automatically under `prefers-reduced-motion: reduce` (keeping `.nb-hero-editorial-panel` at `opacity: 1`).
  - Editorial restraint above the fold: no `< 13px` eyebrow kicker, no bottom hero stat/meta strip, and no low-contrast scroll-cue overlay (`.nb-hero-scroll-cue` omitted) so the MaruBuri title, copy, CTA, and 3-plane imagery hold clean WCAG contrast.
  - Primary hero CTA (`ActionButton` with `whitespace-nowrap`) enforces single-line geometry (`height <= 52px`) across mobile (`375px`), tablet (`768px`), and desktop (`1440px`), with mobile portrait sightline alignment (`object-position: 58% 58%` under `@media (max-width: 767px)`) keeping the timber window jamb and distant ridges in frame.
- **Topic Portals & Off-Screen Rendering**:
  - 6 Topic Portal cards render dual light/dark imagery (`12` `<img>` nodes in DOM, toggled cleanly by `[data-theme]` with `nb-warm-opposite-theme` event warming) with `daily` mug focal alignment (`object-position: 78% 55%`) and zero broken images.
  - On mobile touch viewports (`@media (max-width: 639px)`), side carousel arrow buttons hide so cards (`width: min(17.5rem, 86%)`) snap-scroll cleanly without clipping copy while hinting the adjacent slide.
  - Below-the-fold sections use `.nb-cv-auto` (`content-visibility: auto; contain-intrinsic-size`) to reduce initial main-thread rendering cost without CLS.

## 4. Navigation, Chrome & Theme Continuity

- **3-Zone Floating Navigation (`UmbrellaFloatingNav`)**:
  - Brand anchor (`buenhyden`) -> `/[locale]/`
  - Umbrella groups: `기록 ▾` (All Archive + 6 topic portals) and `소개 ▾` (About, Experiences, Projects, Skills)
  - Right controls: `🔍 ⌘K` (`CommandPaletteModal`), `🌐 KO/EN` locale switcher, fixed-width `☀️/🌙` theme toggle, reading progress hairline on `/[locale]/entries/[slug]/`, and skip-to-content link.
- **Before-Paint Theme Hydration & Cross-Tab Sync**: Synchronous inline script in `src/app/layout.tsx` sets `data-theme`, `colorScheme`, and `<meta name="color-scheme">` (`buenhyden-spatial-theme` or `prefers-color-scheme`) before first paint; `BlogShell.tsx` syncs cross-tab `storage` events and dispatches `nb-warm-opposite-theme` on toggle.
- **Footer (`SiteFooter`)**: Personal colophon links with `businessInfo` strictly omitted.

## 5. Visual Media & 35mm Film Aesthetic

- Only lightweight locally converted `.avif` / `.webp` derivatives live under `public/images/{parallax,thumbnails,content,external,og}/`, indexed into `src/generated/image-manifest.json` by `scripts/media/build-content-media.mjs`.
- Legacy technical diagrams that clashed with the 35mm film aesthetic are excluded; technical entries automatically resolve to `#29/#30` (`tech-dial-light`/`dark`) thumbnails.
- Zero raw master files, zero Git LFS dependencies, and zero broken `<img>` tags in static output.

## 6. Visual Reader Postures (`DRP`) & CLS Container Guards

- Visual layout posture per topic is governed by `config/taxonomy/rendering-profiles.json` (`TOPIC_PROFILE_POLICY`, code `DRP`):
  - `daily` -> `essay` (allowed: `essay`, `photo-journal`)
  - `travel` -> `photo-journal` (allowed: `photo-journal`, `essay`) — lazily mounts `TravelMaps` via `next/dynamic({ ssr: false })` only when `waypoints` exist
  - `learning` -> `study-note` (allowed: `study-note`, `essay`)
  - `tech` -> `tech-spec` (allowed: `tech-spec`, `study-note`)
  - `making` -> `build-log` (allowed: `build-log`, `tech-spec`, `photo-journal`)
  - `culture` -> `critique` (allowed: `critique`, `essay`)
- `<BlogEditorialAdSlot />` reserves explicit `min-height` containers (`120px` / `280px`) so optional AdSense or editorial series fallback causes zero Cumulative Layout Shift (CLS). See [PRODUCT.md](PRODUCT.md#4-production-seo-aeo--advertising-policy) for consent, privacy, and advertising policy.
