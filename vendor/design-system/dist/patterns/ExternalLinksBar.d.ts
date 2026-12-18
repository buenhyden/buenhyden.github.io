import React from 'react';

type ExternalLinkKind = 'github' | 'demo' | 'docs' | 'spec' | 'package';
interface ExternalLinkItem {
    id: string;
    label: string;
    href: string;
    kind?: ExternalLinkKind;
    primary?: boolean;
}
interface ExternalLinksBarProps {
    heading?: string;
    links: readonly ExternalLinkItem[];
    className?: string;
}
/**
 * `<ExternalLinksBar />` (`@buenhyden/design-system/patterns/ExternalLinksBar`)
 * Conditional verified external links strip for case studies, product specs,
 * open-source packages, and service deployments. Renders nothing when `links` is empty.
 */
declare function ExternalLinksBar({ heading, links, className, }: ExternalLinksBarProps): React.JSX.Element | null;

export { type ExternalLinkItem, type ExternalLinkKind, ExternalLinksBar, type ExternalLinksBarProps };
