import React from 'react';

interface SiteFooterBusinessInfo {
    companyName: string;
    representative?: string;
    registrationNumber?: string;
    ecommerceLicenseNumber?: string;
    address?: string;
    supportEmail?: string;
    termsHref?: string;
    termsLabel?: string;
}
interface SiteFooterContactLink {
    id: string;
    label: string;
    href: string;
    icon?: 'github' | 'linkedin' | 'email' | 'rss' | 'globe';
    external?: boolean;
    ariaLabel?: string;
}
interface SiteFooterSitemapItem {
    label: string;
    href?: string;
    onClick?: () => void;
    emphasized?: boolean;
    spanTwoColumns?: boolean;
    isSearchTrigger?: boolean;
}
interface SiteFooterSitemapGroup {
    heading: string;
    twoColumnGrid?: boolean;
    items: readonly SiteFooterSitemapItem[];
}
interface SiteFooterPrivacyNotice {
    triggerLabel: string;
    modalKicker: string;
    modalTitle: string;
    modalIntro: string;
    closeLabel: string;
    /** Dedicated static `/[locale]/privacy/` route for standalone deep-linking */
    fullPageHref?: string;
    fullPageLabel?: string;
    sections: readonly {
        title: string;
        body: string;
    }[];
}
interface SiteFooterColophonLink {
    id: string;
    label: string;
    href: string;
    external?: boolean;
}
interface SiteFooterProps {
    brandName: string;
    brandHref?: string;
    ethosLines: readonly string[];
    contactLinks?: readonly SiteFooterContactLink[];
    sitemapGroups: readonly SiteFooterSitemapGroup[];
    copyrightText: string;
    citationNote?: string;
    topButtonLabel?: string;
    topButtonAriaLabel?: string;
    onScrollTop?: () => void;
    onHoverHref?: (href: string) => void;
    privacyNotice?: SiteFooterPrivacyNotice;
    /** Optional localized feed/sitemap indicator links rendered in the bottom colophon bar */
    colophonLinks?: readonly SiteFooterColophonLink[];
    /**
     * Optional legal entity metadata:
     * - `undefined`: Quiet personal monograph/blog colophon
     * - `{ companyName, ... }`: Corporate Business / SaaS Web Service legal entity bar
     */
    businessInfo?: SiteFooterBusinessInfo;
    /** Optional compact container mode for live catalog previews */
    containedPreview?: boolean;
}
/**
 * `<SiteFooter />` (`@buenhyden/design-system/primitives/SiteFooter`)
 * 2-tier multi-site editorial/corporate colophon supporting both Personal Blog mode
 * (`businessInfo={undefined}`) and Business / Web Service Legal Entity mode (`businessInfo={...}`).
 */
declare function SiteFooter({ brandName, brandHref, ethosLines, contactLinks, sitemapGroups, copyrightText, citationNote, topButtonLabel, topButtonAriaLabel, onScrollTop, onHoverHref, privacyNotice, colophonLinks, businessInfo, containedPreview, }: SiteFooterProps): React.JSX.Element;

export { SiteFooter, type SiteFooterBusinessInfo, type SiteFooterColophonLink, type SiteFooterContactLink, type SiteFooterPrivacyNotice, type SiteFooterProps, type SiteFooterSitemapGroup, type SiteFooterSitemapItem };
