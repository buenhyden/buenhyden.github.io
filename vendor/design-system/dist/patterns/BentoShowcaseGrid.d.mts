import React from 'react';
import { CategoryAccentId } from '../tokens.mjs';

interface BentoShowcaseItem {
    id: string;
    /** Responsive 12-column span on `lg+` (`4` = 1/3, `6` = 1/2, `8` = 2/3, `12` = full) */
    colSpan?: 4 | 6 | 8 | 12;
    kicker: string;
    title: string;
    description: string;
    /** Optional quantified outcome or proof metric */
    metricLabel?: string;
    metricValue?: string;
    metaItems?: readonly string[];
    ctaLabel?: string;
    href?: string;
    categoryTone?: CategoryAccentId | 'neutral';
}
interface BentoShowcaseGridProps {
    items: readonly BentoShowcaseItem[];
    className?: string;
}
/**
 * `<BentoShowcaseGrid />` (`@buenhyden/design-system/patterns/BentoShowcaseGrid`)
 * Asymmetric 12-column Bento layout using Tier-2 flat hairline surfaces
 * (`border border-rim bg-canvas-subtle/50 shadow-none`) and unboxed metadata.
 */
declare function BentoShowcaseGrid({ items, className, }: BentoShowcaseGridProps): React.JSX.Element;

export { BentoShowcaseGrid, type BentoShowcaseGridProps, type BentoShowcaseItem };
