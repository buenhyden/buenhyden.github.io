import React from 'react';
import { CategoryAccentId, ThemeMode } from '../tokens.mjs';
import { LocaleSwitcherOption } from './LocaleSwitcher.mjs';

interface UmbrellaMenuChildItem {
    id: string;
    label: string;
    subtitle?: string;
    href: string;
    count?: number | string;
    active?: boolean;
    categoryTone?: CategoryAccentId;
}
interface UmbrellaNavGroup {
    id: string;
    label: string;
    active?: boolean;
    featuredItem?: UmbrellaMenuChildItem;
    sectionHeading?: string;
    items: readonly UmbrellaMenuChildItem[];
}
interface DirectNavItem {
    id: string;
    label: string;
    href: string;
    active?: boolean;
}
interface UmbrellaFloatingNavProps {
    brandName: string;
    brandHref?: string;
    isBrandActive?: boolean;
    /** Zone 2 umbrella dropdown groups (e.g., Blog `기록 ▾ / 소개 ▾`, Business `Solutions ▾ / Company ▾`) */
    umbrellaGroups?: readonly UmbrellaNavGroup[];
    /** Optional direct single-line navigation links in Zone 2 */
    directLinks?: readonly DirectNavItem[];
    /** Optional search action in Zone 3 (`🔍 ⌘K`) */
    onOpenSearch?: () => void;
    searchLabel?: string;
    searchShortcutHint?: string;
    /** Optional locale switcher configuration */
    locales?: readonly LocaleSwitcherOption[];
    activeLocale?: string;
    onSelectLocale?: (code: string) => void;
    localeSectionLabel?: string;
    /** Dual-lighting theme toggle */
    theme: ThemeMode;
    onToggleTheme: () => void;
    themeToggleLabel?: string;
    /** Optional primary CTA button for Business / SaaS Web Service headers */
    primaryAction?: {
        label: string;
        href?: string;
        onClick?: () => void;
    };
    /** Reading progress ratio (`0..1`) rendered along the bottom 1.5px capsule hairline */
    readingProgress?: number | null;
    openMenuLabel?: string;
    closeMenuLabel?: string;
    /** Accessible label for the primary `<nav>` landmark (defaults to `"Primary"`, avoiding redundant "Navigation" role repetition) */
    primaryNavLabel?: string;
    /** Renders relative inside a catalog showcase box instead of fixed at viewport top */
    containedPreview?: boolean;
    /**
     * Optional cinematic opening-frame mode (`nano-banana-parallax`):
     * keeps the floating capsule visually hidden and `inert` at `scrollY <= 48`
     * until the reader scrolls past the opening full-bleed hero frame.
     */
    hideAtTop?: boolean;
    onNavigateHref?: (href: string) => void;
    onHoverHref?: (href: string) => void;
}
/**
 * `<UmbrellaFloatingNav />` (`@buenhyden/design-system/primitives/UmbrellaFloatingNav`)
 * 3-Zone Canonical Floating Glass Navigation Capsule with umbrella dropdowns,
 * keyboard Escape dismissal, 1.5px reading progress hairline, and `< 768px` mobile sheet.
 * 100% prop-driven (zero hardcoded site strings or IndexedDB dependencies).
 */
declare function UmbrellaFloatingNav({ brandName, brandHref, isBrandActive, umbrellaGroups, directLinks, onOpenSearch, searchLabel, searchShortcutHint, locales, activeLocale, onSelectLocale, localeSectionLabel, theme, onToggleTheme, themeToggleLabel, primaryAction, readingProgress, openMenuLabel, closeMenuLabel, primaryNavLabel, containedPreview, hideAtTop, onNavigateHref, onHoverHref, }: UmbrellaFloatingNavProps): React.JSX.Element;

export { type DirectNavItem, UmbrellaFloatingNav, type UmbrellaFloatingNavProps, type UmbrellaMenuChildItem, type UmbrellaNavGroup };
