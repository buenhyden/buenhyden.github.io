import React from 'react';
import { ThemeMode, CategoryAccentId } from '../tokens.mjs';
import { SystemAssetVariant } from './OptimizedSystemDualLayer.mjs';

type PlaceholderVariant = 'hero-horizon' | 'hero-window' | 'hero-bokeh' | 'portal' | 'thumbnail';
interface DualLightingStagePlaneProps {
    /** Multi-tier responsive Daylight system asset variant (`AVIF` + `WebP` + `LQIP`) */
    dayVariant?: SystemAssetVariant;
    /** Multi-tier responsive Midnight system asset variant (`AVIF` + `WebP` + `LQIP`) */
    nightVariant?: SystemAssetVariant;
    /** Resolved Daylight image URL / ObjectURL / CDN path (fallback when `dayVariant` is omitted) */
    daySrc?: string;
    /** Resolved Midnight image URL / ObjectURL / CDN path (fallback when `nightVariant` is omitted) */
    nightSrc?: string;
    dayAlt?: string;
    nightAlt?: string;
    /** Explicit theme override; falls back to `useDesignSystemTheme().theme` */
    theme?: ThemeMode;
    placeholderVariant?: PlaceholderVariant;
    categoryTone?: CategoryAccentId | 'neutral';
    /** Optional subtle caption shown on unmounted thumbnail placeholders */
    placeholderLabel?: string;
    /** Responsive `<source sizes="...">` descriptor (defaults to `100vw` for stages, card sizes for thumbnails) */
    sizes?: string;
    /**
     * When true, applies `fetchPriority="high"` ONLY to the active theme's plane
     * and defers mounting/decoding the opposite theme's plane until `requestIdleCallback`.
     */
    lcpPriority?: boolean;
    /** Eagerly load the active-theme layer (`loading="eager"`) without competing for LCP `fetchPriority="high"` */
    eager?: boolean;
    /** Optional parent-managed viewport visibility state to avoid duplicate `IntersectionObserver` instances */
    externalInViewport?: boolean;
    /** Dynamically promote layer to GPU (`will-change: transform`) while visible in viewport */
    enableParallaxGpu?: boolean;
    onIdleOppositeDecode?: (inactiveSrc: string) => void;
    className?: string;
    imgClassName?: string;
}
/**
 * Pure domain-agnostic Dual-Lighting spatial plane (`@buenhyden/design-system/parallax/DualLightingStagePlane`).
 * Delegates active-theme-first `<picture>` (`AVIF` + `WebP`) rendering and dynamic GPU layer promotion
 * to `<OptimizedSystemDualLayer />`, with Zero-Broken-Image CSS gradient fallbacks.
 */
declare function DualLightingStagePlane({ dayVariant, nightVariant, daySrc, nightSrc, dayAlt, nightAlt, theme: propTheme, placeholderVariant, categoryTone, placeholderLabel, sizes, lcpPriority, eager, externalInViewport, enableParallaxGpu, onIdleOppositeDecode, className, imgClassName, }: DualLightingStagePlaneProps): React.JSX.Element;

export { DualLightingStagePlane, type DualLightingStagePlaneProps, type PlaceholderVariant };
