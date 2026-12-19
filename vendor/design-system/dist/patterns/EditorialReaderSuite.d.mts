import React from 'react';
import { CategoryAccentId } from '../tokens.mjs';

interface TocSectionItem {
    id: string;
    heading: string;
}
interface ScalableTocProps {
    sections: readonly TocSectionItem[];
    activeSectionId: string;
    title?: string;
    maxCollapsedItems?: number;
    expandLabel?: (totalCount: number) => string;
    collapseLabel?: string;
    tone?: 'accent' | 'category';
    className?: string;
}
/**
 * `<ScalableToc />` (`@buenhyden/design-system/patterns/EditorialReaderSuite`)
 * Scales cleanly across `0`, `1..6`, and `7..N` headings:
 * - Gracefully omitted when 0 valid headings exist.
 * - Uses an active-centered window in collapsed mode so sticky companion rails
 *   never overflow the viewport, plus an expandable scroll-bounded full view.
 */
declare function ScalableToc({ sections, activeSectionId, title, maxCollapsedItems, expandLabel, collapseLabel, tone, className, }: ScalableTocProps): React.JSX.Element | null;
interface DualThemeCodeBlockProps {
    code: string;
    /** Optional pre-highlighted HTML (e.g., Shiki dual-theme markup using `--shiki-light` / `--shiki-dark`) */
    highlightedHtml?: string;
    filename?: string;
    language?: string;
    caption?: string;
    copyLabel?: string;
    copiedLabel?: string;
    copiedAnnouncement?: string;
    tone?: 'accent' | 'category';
    className?: string;
}
/**
 * `<DualThemeCodeBlock />` (`@buenhyden/design-system/patterns/EditorialReaderSuite`)
 * Dual-lighting syntax frame with scroll-edge shadows, clipboard button,
 * `aria-live` accessibility status, and optional caption.
 */
declare function DualThemeCodeBlock({ code, highlightedHtml, filename, language, caption, copyLabel, copiedLabel, copiedAnnouncement, tone, className, }: DualThemeCodeBlockProps): React.JSX.Element | null;
interface EditorialCalloutColumn {
    id: string;
    label: string;
    body: string;
    emphasized?: boolean;
}
type EditorialCalloutProps = {
    variant: 'synthesis';
    kicker: string;
    points: readonly string[];
    tone?: 'accent' | 'category';
    className?: string;
} | {
    variant: 'quote';
    kicker: string;
    metaRight?: string;
    quote: string;
    attribution?: string;
    secondaryAttribution?: string;
    icon?: React.ReactNode;
    tone?: 'accent' | 'category';
    className?: string;
} | {
    variant: 'columns';
    kicker: string;
    metaRight?: string;
    title: string;
    columns: readonly EditorialCalloutColumn[];
    footnoteLabel?: string;
    footnoteText?: string;
    icon?: React.ReactNode;
    tone?: 'accent' | 'category';
    className?: string;
};
/**
 * `<EditorialCallout />` (`@buenhyden/design-system/patterns/EditorialReaderSuite`)
 * Flat Tier-2 hairline editorial inset (`border border-rim bg-canvas-subtle/50`, zero `border-l-4`)
 * supporting Synthesis Takeaways, Serif Pull-Quotes, and Multi-Column Mental Models / Before-After / ADRs.
 */
declare function EditorialCallout(props: EditorialCalloutProps): React.JSX.Element | null;
interface MetadataSlipRow {
    id: string;
    label: string;
    value?: string | null;
    layout?: 'inline' | 'stacked';
    emphasized?: boolean;
    serif?: boolean;
    mono?: boolean;
    dividerBefore?: boolean;
}
interface MetadataSlipCardProps {
    title: string;
    codeBadge?: string;
    icon?: React.ReactNode;
    rows: readonly MetadataSlipRow[];
    footerSlot?: React.ReactNode;
    tone?: 'accent' | 'category';
    className?: string;
}
/**
 * `<MetadataSlipCard />` (`@buenhyden/design-system/patterns/EditorialReaderSuite`)
 * Standardized right-rail companion metadata slip modeled after `<StudySourceSlip />`.
 * Automatically omits rows whose `value` is empty/undefined with zero blank borders.
 */
declare function MetadataSlipCard({ title, codeBadge, icon, rows, footerSlot, tone, className, }: MetadataSlipCardProps): React.JSX.Element | null;
interface PrevNextBridgeLink {
    href: string;
    directionLabel: string;
    title: string;
    badgeText?: string;
    codeText?: string;
    categoryTone?: CategoryAccentId;
}
interface PrevNextBridgeProps {
    prev?: PrevNextBridgeLink | null;
    next?: PrevNextBridgeLink | null;
    ariaLabel?: string;
    onHoverHref?: (href: string) => void;
    className?: string;
}
/**
 * `<PrevNextBridge />` (`@buenhyden/design-system/patterns/EditorialReaderSuite`)
 * Enforces canonical Left = Previous / Right = Next spatial navigation across
 * articles, project case studies, capability domains, and documentation chapters.
 */
declare function PrevNextBridge({ prev, next, ariaLabel, onHoverHref, className, }: PrevNextBridgeProps): React.JSX.Element | null;
interface SeriesDigestEntry {
    id: string;
    title: string;
    href: string;
    meta?: string;
    current?: boolean;
}
interface SeriesDigestBoxProps {
    kicker?: string;
    seriesTitle: string;
    entries: readonly SeriesDigestEntry[];
    defaultOpen?: boolean;
    currentBadgeLabel?: string;
    tone?: 'accent' | 'category';
    onHoverHref?: (href: string) => void;
    className?: string;
}
/**
 * `<SeriesDigestBox />` (`@buenhyden/design-system/patterns/EditorialReaderSuite`)
 * Native `<details>` / `<summary>` multi-part series index box with `tabular-nums`
 * episode counter and `aria-current="page"` indicator for the active article.
 */
declare function SeriesDigestBox({ kicker, seriesTitle, entries, defaultOpen, currentBadgeLabel, tone, onHoverHref, className, }: SeriesDigestBoxProps): React.JSX.Element | null;

export { DualThemeCodeBlock, type DualThemeCodeBlockProps, EditorialCallout, type EditorialCalloutColumn, type EditorialCalloutProps, MetadataSlipCard, type MetadataSlipCardProps, type MetadataSlipRow, PrevNextBridge, type PrevNextBridgeLink, type PrevNextBridgeProps, ScalableToc, type ScalableTocProps, SeriesDigestBox, type SeriesDigestBoxProps, type SeriesDigestEntry, type TocSectionItem };
