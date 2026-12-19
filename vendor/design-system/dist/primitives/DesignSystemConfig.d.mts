import React from 'react';

interface DesignSystemLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
    href: string;
    prefetch?: boolean;
    replace?: boolean;
    scroll?: boolean;
    shallow?: boolean;
}
type DesignSystemLinkComponent = React.ComponentType<DesignSystemLinkProps>;
interface DesignSystemNavigationAdapter {
    /** Optional host pathname getter (defaults to `window.location.pathname`) */
    getPathname?: () => string;
    /** Optional host search string getter (defaults to `window.location.search`) */
    getSearch?: () => string;
    /** Optional history replace callback (defaults to `window.history.replaceState`) */
    replaceUrl?: (nextUrl: string) => void;
    /** Optional history push callback (defaults to `window.history.pushState`) */
    pushUrl?: (nextUrl: string) => void;
}
interface DesignSystemConfigValue {
    /** Optional framework router link adapter (e.g., Next.js `Link` or React Router `Link`) */
    linkComponent?: DesignSystemLinkComponent;
    /** Optional URL/history adapter for facet synchronization */
    navigationAdapter?: DesignSystemNavigationAdapter;
}
interface DesignSystemConfigProviderProps extends DesignSystemConfigValue {
    children: React.ReactNode;
}
/**
 * `<DesignSystemConfigProvider />` (`@buenhyden/design-system/primitives/DesignSystemConfig`)
 * Framework-agnostic dependency injection boundary allowing Next.js App Router, Vite SPA,
 * Capacitor, or Tauri hosts to supply an optional custom link or navigation adapter.
 * Uses a global Symbol singleton context so root and subpath imports share one Context.
 */
declare function DesignSystemConfigProvider({ linkComponent, navigationAdapter, children, }: DesignSystemConfigProviderProps): React.JSX.Element;
declare function useDesignSystemConfig(): DesignSystemConfigValue;

export { DesignSystemConfigProvider, type DesignSystemConfigProviderProps, type DesignSystemConfigValue, type DesignSystemLinkComponent, type DesignSystemLinkProps, type DesignSystemNavigationAdapter, DesignSystemConfigProvider as default, useDesignSystemConfig };
