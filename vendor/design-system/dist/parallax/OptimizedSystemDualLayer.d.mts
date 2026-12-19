import React from 'react';
import { ThemeMode } from '../tokens.mjs';

interface SystemAssetVariant {
    id?: string;
    base?: string;
    aspect?: string;
    /** Default WebP fallback URL (or live IndexedDB ObjectURL override) */
    src: string;
    /** Responsive multi-tier WebP srcSet (omitted when overridden by a live IndexedDB blob URL) */
    webpSrcSet?: string;
    /** Responsive multi-tier AVIF srcSet (omitted when overridden by a live IndexedDB blob URL) */
    avifSrcSet?: string;
    /** 24px base64 LQIP backdrop for opaque layers; null for RGBA transparent layers (#03-#06) */
    blurDataURL?: string | null;
    hasAlpha?: boolean;
}
declare const WARM_OPPOSITE_THEME_EVENT = "nb-warm-opposite-theme";
/**
 * Triggers immediate hydration & async decode of opposite-theme `<picture>` layers
 * when the reader hovers or focuses the Daylight/Midnight theme toggle button.
 */
declare function warmOppositeThemeLayers(): void;
interface OptimizedSystemDualLayerProps {
    dayAsset?: SystemAssetVariant;
    nightAsset?: SystemAssetVariant;
    activeTheme: ThemeMode;
    sizes?: string;
    /** Prioritize active-theme LCP image decode (`fetchPriority="high"`, `loading="eager"`) */
    priority?: boolean;
    /** Eagerly load the active-theme layer (`loading="eager"`) without competing for LCP `fetchPriority="high"` */
    eager?: boolean;
    /** Optional parent-managed viewport visibility state to avoid duplicate `IntersectionObserver` instances */
    externalInViewport?: boolean;
    /** Promote layer to GPU (`will-change: transform`) ONLY while visible in viewport */
    enableParallaxGpu?: boolean;
    focalClassName?: string;
    imgClassName?: string;
    className?: string;
    dayAlt?: string;
    nightAlt?: string;
    onIdleOppositeDecode?: (inactiveSrc: string) => void;
    onAssetError?: (failedSrc: string) => void;
}
/**
 * `<OptimizedSystemDualLayer />` (`@buenhyden/design-system/parallax/OptimizedSystemDualLayer`)
 * Color-preserved responsive `<picture>` (`AVIF` -> `WebP`) renderer for `#01`–`#38` system assets:
 * 1. Active-Theme-First LCP: mounts and decodes ONLY the active theme's asset immediately;
 *    defers opposite-theme mounting until `requestIdleCallback` or theme-toggle pointer intent.
 * 2. Dynamic GPU Layer Promotion: uses `IntersectionObserver` (`rootMargin: '120px 0px'`) to toggle
 *    `will-change: transform` strictly while in viewport, reclaiming VRAM offscreen.
 * 3. Zero color re-grading filters — preserves native Nano Banana 3 Day/Night color temperature.
 */
declare function OptimizedSystemDualLayer({ dayAsset, nightAsset, activeTheme, sizes, priority, eager, externalInViewport, enableParallaxGpu, focalClassName, imgClassName, className, dayAlt, nightAlt, onIdleOppositeDecode, onAssetError, }: OptimizedSystemDualLayerProps): React.JSX.Element;

export { OptimizedSystemDualLayer, type OptimizedSystemDualLayerProps, type SystemAssetVariant, WARM_OPPOSITE_THEME_EVENT, warmOppositeThemeLayers };
