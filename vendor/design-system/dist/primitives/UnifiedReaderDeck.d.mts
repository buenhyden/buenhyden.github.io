import React from 'react';

interface ReaderTocSection {
    id: string;
    heading: string;
}
interface UnifiedReaderDeckProps {
    /** Ordered section anchors for the mobile collapsible TOC & desktop sticky rail */
    sections?: readonly ReaderTocSection[];
    activeSectionId?: string;
    tocHeaderLabel?: string;
    mobileExpandLabel?: string;
    mobileCollapseLabel?: string;
    /** Optional mobile summary metadata rendered below the mobile TOC when expanded */
    mobileMetaSummary?: React.ReactNode;
    /** Primary reading rail (`Col 1–8` on `lg+`) */
    children: React.ReactNode;
    /** Sticky right companion rail (`Col 9–12` on `lg+`) */
    companionRail?: React.ReactNode;
    /** Force mobile companion bar visible inside wide desktop design-system previews */
    forceShowMobileBarInPreview?: boolean;
    className?: string;
}
/**
 * `<UnifiedReaderDeck />` (`@buenhyden/design-system/primitives/UnifiedReaderDeck`)
 * Left-anchored 12-column editorial/documentation grid:
 * - `Col 1–8`: Primary prose / specification rail + `< 1024px` collapsible companion bar
 * - `Col 9–12`: Sticky desktop companion rail (`lg:sticky lg:top-24`)
 */
declare function UnifiedReaderDeck({ sections, activeSectionId, tocHeaderLabel, mobileExpandLabel, mobileCollapseLabel, mobileMetaSummary, children, companionRail, forceShowMobileBarInPreview, className, }: UnifiedReaderDeckProps): React.JSX.Element;

export { type ReaderTocSection, UnifiedReaderDeck, type UnifiedReaderDeckProps };
