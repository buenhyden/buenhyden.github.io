import React from 'react';

type EditorialAdSlotVariant = 'archive-feed' | 'article-footer' | 'article-sidebar' | 'sidebar-companion';
interface EditorialAdSlotProps {
    variant?: EditorialAdSlotVariant;
    kicker: string;
    title: string;
    description: string;
    ctaLabel: string;
    ctaHref: string;
    external?: boolean;
    /** Visual emphasis style (`house` uses primary ink CTA; `sponsored` uses bordered surface CTA) */
    tone?: 'house' | 'sponsored';
    /** Optional custom render slot (e.g. external ad network mount) receiving lazy activation state */
    adRenderSlot?: (activated: boolean) => React.ReactNode;
    /** Optional CLS-reserving minimum height class override (defaults to `min-h-[120px]`) */
    minHeightClass?: string;
    ariaLabel?: string;
    className?: string;
}
/**
 * `<EditorialAdSlot />` (`@buenhyden/design-system/patterns/EditorialAdSlot`)
 * CLS = 0 Display / House Promotion / Callout Slot enforcing Tier-2 flat hairline
 * surface discipline (`border border-rim bg-canvas-subtle/50 shadow-none`),
 * `250px` `IntersectionObserver` lazy-mounting, and `@media print` suppression (`data-ds-block="editorial-ad"`).
 */
declare function EditorialAdSlot({ variant, kicker, title, description, ctaLabel, ctaHref, external, tone, adRenderSlot, minHeightClass, ariaLabel, className, }: EditorialAdSlotProps): React.JSX.Element;

export { EditorialAdSlot, type EditorialAdSlotProps, type EditorialAdSlotVariant };
