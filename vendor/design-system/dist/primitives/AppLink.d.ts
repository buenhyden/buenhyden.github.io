import React from 'react';
import NextLink from 'next/link';

type AppLinkProps = React.ComponentProps<typeof NextLink> & {
    /** Optional callback fired on pointer hover to allow host apps to pre-warm route assets */
    onHoverHref?: (href: string) => void;
};
/**
 * Pure domain-agnostic Next.js Link primitive (`@buenhyden/design-system/primitives/AppLink`).
 * Defaults `prefetch={false}` to prevent automatic IntersectionObserver RSC bursts,
 * while exposing an optional `onHoverHref` hook for host-level asset pre-decoding.
 */
declare function AppLink({ prefetch, onPointerEnter, onHoverHref, href, ...props }: AppLinkProps): React.JSX.Element;

export { AppLink, type AppLinkProps, AppLink as default };
