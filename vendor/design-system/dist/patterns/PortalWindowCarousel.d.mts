import React from 'react';
import { SystemAssetVariant } from '../parallax/OptimizedSystemDualLayer.mjs';
import { CategoryAccentId, ThemeMode } from '../tokens.mjs';

interface PortalWindowCardItem {
    id: string;
    codeLabel?: string;
    countLabel?: string;
    title: string;
    subtitle: string;
    href: string;
    categoryTone?: CategoryAccentId;
    daySrc?: string;
    nightSrc?: string;
    dayAsset?: SystemAssetVariant;
    nightAsset?: SystemAssetVariant;
    focalClassName?: string;
}
interface PortalWindowCarouselProps {
    kicker?: string;
    heading?: string;
    items: readonly PortalWindowCardItem[];
    activeTheme?: ThemeMode;
    prevAriaLabel?: string;
    nextAriaLabel?: string;
    onHoverHref?: (href: string) => void;
    renderBackdrop?: (item: PortalWindowCardItem) => React.ReactNode;
    className?: string;
}
/**
 * `<PortalWindowCarousel />` (`@buenhyden/design-system/patterns/PortalWindowCarousel`)
 * Spatial horizontal window track featuring dedicated Left & Right floating glass
 * gutter buttons (zero card intrusion), fine-pointer micro-parallax (`--card-mx`, `--card-my`),
 * and measured WCAG AA contrast scrims.
 */
declare function PortalWindowCarousel({ kicker, heading, items, activeTheme, prevAriaLabel, nextAriaLabel, onHoverHref, renderBackdrop, className, }: PortalWindowCarouselProps): React.JSX.Element | null;

export { type PortalWindowCardItem, PortalWindowCarousel, type PortalWindowCarouselProps };
