import React from 'react';
import { CategoryAccentId, ThemeMode } from '../tokens.mjs';
import { AbstractVisualSlot } from '../media/AbstractVisualStage.mjs';
import { SystemAssetVariant } from '../parallax/OptimizedSystemDualLayer.mjs';

interface UnifiedArchiveCardProps {
    href: string;
    title: string;
    excerpt: string;
    layout?: 'grid' | 'list';
    categoryTone?: CategoryAccentId | 'neutral';
    kickerLabel?: string;
    codeLabel?: string;
    dateLabel?: string;
    durationLabel?: string;
    seriesLabel?: string;
    dayThumbVariant?: SystemAssetVariant;
    nightThumbVariant?: SystemAssetVariant;
    dayThumbSrc?: string;
    nightThumbSrc?: string;
    dayThumbAlt?: string;
    nightThumbAlt?: string;
    /** Optional 0KB token-driven abstract visual stage (or custom visual node) replacing bitmap thumbnail */
    abstractVisual?: AbstractVisualSlot;
    placeholderLabel?: string;
    theme?: ThemeMode;
    /** Optional micro-overlay in top-left of thumbnail (e.g., location/status caption) */
    thumbnailOverlay?: React.ReactNode;
    /** Optional 1-line domain micro-metadata below title */
    microSubtitle?: React.ReactNode;
    /** Optional independent sibling link (rendered at z-20 without nested <a> tags) */
    secondaryLink?: {
        label: string;
        href: string;
        external?: boolean;
    };
    readLabel?: string;
    onBeforeNavigate?: () => void;
    onHoverHref?: (href: string) => void;
}
/**
 * `<UnifiedArchiveCard />` (`@buenhyden/design-system/patterns/UnifiedArchiveCard`)
 * Domain-agnostic Grid / List archive, case-study, or changelog card enforcing
 * Tier-2 flat hairline inset discipline (`border border-rim bg-canvas-subtle/50 shadow-none`)
 * and stretched-link accessibility (zero nested `<a>` tags).
 */
declare function UnifiedArchiveCard({ href, title, excerpt, layout, categoryTone, kickerLabel, codeLabel, dateLabel, durationLabel, seriesLabel, dayThumbVariant, nightThumbVariant, dayThumbSrc, nightThumbSrc, dayThumbAlt, nightThumbAlt, abstractVisual, placeholderLabel, theme, thumbnailOverlay, microSubtitle, secondaryLink, readLabel, onBeforeNavigate, onHoverHref, }: UnifiedArchiveCardProps): React.JSX.Element;

export { UnifiedArchiveCard, type UnifiedArchiveCardProps };
