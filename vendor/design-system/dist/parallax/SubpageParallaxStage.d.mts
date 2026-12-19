import React from 'react';
import { ThemeMode, CategoryAccentId } from '../tokens.mjs';
import { AbstractVisualSlot } from '../media/AbstractVisualStage.mjs';
import { SystemAssetVariant } from './OptimizedSystemDualLayer.mjs';

interface SubpageParallaxStageProps {
    /** Simple text kicker (rendered when `eyebrow` is omitted) */
    kicker?: string;
    /** Custom top eyebrow node (e.g., breadcrumb link) */
    eyebrow?: React.ReactNode;
    /** Optional unboxed metadata row rendered directly above the H1 title */
    metaLine?: React.ReactNode;
    title: string;
    description: string;
    /** Multi-tier responsive Daylight wide banner variant */
    dayVariant?: SystemAssetVariant;
    /** Multi-tier responsive Midnight wide banner variant */
    nightVariant?: SystemAssetVariant;
    /** Resolved Daylight wide banner image `src` string */
    daySrc?: string;
    /** Resolved Midnight wide banner image `src` string */
    nightSrc?: string;
    /** Optional 0KB token-driven abstract visual stage (or custom visual node) replacing bitmap banner */
    abstractVisual?: AbstractVisualSlot;
    dayAlt?: string;
    nightAlt?: string;
    theme?: ThemeMode;
    /** Optional atmospheric tint overlay class when sharing a fallback banner */
    tintOverlayClass?: string;
    categoryTone?: CategoryAccentId | 'neutral';
    /** Prioritize active-theme LCP banner decode (defaults to true) */
    lcpPriority?: boolean;
    onIdleOppositeDecode?: (inactiveSrc: string) => void;
    /** Optional override of focal object-position classes for responsive testing */
    focalPositionClass?: string;
    /** Contained preview flag for live design system catalog embedding */
    containedPreview?: boolean;
    actions?: React.ReactNode;
}
/**
 * Canonical `<SubpageParallaxStage />` (`@buenhyden/design-system/parallax/SubpageParallaxStage`)
 * Anti-Occlusion Architecture:
 * - Content-driven `h-auto min-h-[360px] sm:min-h-[400px] lg:min-h-[440px]` on outer `<header>`
 *   (no fixed `lg:h-[46vh]` or `lg:max-h-[540px]` that could clip long headers on shorter viewports).
 * - `overflow-hidden` isolated strictly onto the `absolute inset-0` background image wrapper ONLY.
 * - Bottom safe padding `pb-24 sm:pb-26 lg:pb-28` preserving >= 56px breathing room above `-mt-12` decks.
 * - Zero downward `+Y` parallax shift on foreground header copy & CTAs.
 */
declare function SubpageParallaxStage({ kicker, eyebrow, metaLine, title, description, dayVariant, nightVariant, daySrc, nightSrc, abstractVisual, dayAlt, nightAlt, theme, tintOverlayClass, categoryTone, lcpPriority, onIdleOppositeDecode, focalPositionClass, containedPreview, actions, }: SubpageParallaxStageProps): React.JSX.Element;
declare const SpatialSubStage: typeof SubpageParallaxStage;

export { SpatialSubStage, SubpageParallaxStage, type SubpageParallaxStageProps };
