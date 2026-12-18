import React from 'react';
import { ThemeMode } from '../tokens.mjs';
import { SystemAssetVariant } from './OptimizedSystemDualLayer.mjs';

interface ParallaxPlaneAssetPair {
    dayVariant?: SystemAssetVariant;
    nightVariant?: SystemAssetVariant;
    daySrc?: string;
    nightSrc?: string;
    dayAlt?: string;
    nightAlt?: string;
}
interface WindowParallaxHeroPlanes {
    horizon?: ParallaxPlaneAssetPair;
    midplane?: ParallaxPlaneAssetPair;
    foreground?: ParallaxPlaneAssetPair;
}
interface WindowParallaxHeroProps {
    /** 3 spatial planes (Plane 0: Horizon, Plane 1: Midplane Aperture, Plane 2: Foreground Bokeh) */
    planes?: WindowParallaxHeroPlanes;
    theme?: ThemeMode;
    kicker?: string;
    title: string;
    description: string;
    /** Unboxed inline metadata labels rendered with `·` separators */
    metaItems?: readonly string[];
    /** Primary & secondary CTA action nodes */
    actions?: React.ReactNode;
    /** Bottom scroll cue text — opt-in (`undefined` keeps opening frame unobstructed) */
    scrollCueText?: string;
    scrollCueSubtext?: string;
    /**
     * Plane framing mode:
     * - `'viewport'` (default): each plane fills the viewport with responsive `object-cover`.
     * - `'overscan-16x9'`: stacks Planes 0–2 inside a shared centered 16:9 overscan (`108%`)
     *   stage so RGBA cutouts (`#03`–`#06`) stay locked to horizon landmarks on ultrawide & mobile.
     */
    framing?: 'viewport' | 'overscan-16x9';
    /**
     * Title placement mode:
     * - `'foreground-card'` (default): Tier-1 frosted glass editorial panel above Plane 2 (`z-30`).
     * - `'z-sandwiched'`: monumental display title sandwiched at `z-[5]` between Plane 0 (`z-0`)
     *   and Plane 1 RGBA cutout (`z-10`) with zero boxed chrome.
     */
    titleLayer?: 'foreground-card' | 'z-sandwiched';
    /** Prioritize active-theme LCP image decode */
    lcpPriority?: boolean;
    onIdleOppositeDecode?: (inactiveSrc: string) => void;
    /** Optional custom sticky scroll track height */
    trackHeightClass?: string;
    /** Contained interactive preview mode for design system documentation playgrounds */
    containedPreview?: boolean;
    /** Optional manual dolly progress override (`0..1`) for interactive token/parallax playgrounds */
    manualProgress?: number | null;
}
/**
 * `<WindowParallaxHero />` (`@buenhyden/design-system/parallax/WindowParallaxHero`)
 * 3-plane GPU-accelerated sticky dolly-in + pointer micro-parallax hero stage.
 * Uses `IntersectionObserver` (`rootMargin: '120px 0px'`) to dynamically promote `will-change: transform`
 * strictly while visible in viewport, reclaiming GPU VRAM once scrolled into the cover deck.
 */
declare function WindowParallaxHero({ planes, theme, kicker, title, description, metaItems, actions, scrollCueText, scrollCueSubtext, framing, titleLayer, lcpPriority, onIdleOppositeDecode, trackHeightClass, containedPreview, manualProgress, }: WindowParallaxHeroProps): React.JSX.Element;

export { type ParallaxPlaneAssetPair, WindowParallaxHero, type WindowParallaxHeroPlanes, type WindowParallaxHeroProps };
