import React from 'react';

interface AppLinkHrefObject {
    pathname?: string | null;
    query?: Record<string, string | number | boolean | null | undefined>;
    hash?: string | null;
}
type AppLinkHref = string | AppLinkHrefObject;
interface AppLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
    href: AppLinkHref;
    /** Passed through to router adapters that support prefetching (defaults to `false`) */
    prefetch?: boolean;
    replace?: boolean;
    scroll?: boolean;
    shallow?: boolean;
    /** Force native HTML `<a>` rendering (bypassing router link adapters, e.g., for static files) */
    nativeAnchor?: boolean;
    /** Optional callback fired on pointer hover to allow host apps to pre-warm route assets */
    onHoverHref?: (href: string) => void;
}
/**
 * Framework-independent Link primitive (`@buenhyden/design-system/primitives/AppLink`).
 * Uses an optional host router adapter from `<DesignSystemConfigProvider />` for internal HTML routes,
 * and falls back cleanly to a native HTML `<a>` element for external protocols, static non-HTML files
 * (`.xml`, `.json`, `.txt`, `.pdf`, `.rss`, `.atom`), or non-Next.js runtimes.
 */
declare function AppLink({ prefetch, replace, scroll, shallow, nativeAnchor, onPointerEnter, onHoverHref, href, rel, target, ...props }: AppLinkProps): React.JSX.Element;

export { AppLink, type AppLinkHref, type AppLinkHrefObject, type AppLinkProps, AppLink as default };
