import React from 'react';
import { WorkspaceDensity } from '../tokens.mjs';

interface SidebarNavItem {
    id: string;
    label: string;
    href?: string;
    icon?: React.ReactNode;
    badge?: string | number;
    active?: boolean;
    disabled?: boolean;
    onClick?: () => void;
}
interface SidebarNavSection {
    id: string;
    heading?: string;
    items: readonly SidebarNavItem[];
}
interface SidebarNavProps {
    brandSlot?: React.ReactNode;
    sections: readonly SidebarNavSection[];
    footerSlot?: React.ReactNode;
    collapsed?: boolean;
    onToggleCollapse?: () => void;
    collapseLabel?: string;
    expandLabel?: string;
    ariaLabel?: string;
    className?: string;
}
/**
 * `<SidebarNav />` (`@buenhyden/design-system/primitives/AppWorkspaceShell`)
 * Collapsible desktop navigation rail supporting grouped sections, active `aria-current="page"`,
 * `tabular-nums` badges, and accessible icon-only mode.
 */
declare function SidebarNav({ brandSlot, sections, footerSlot, collapsed, onToggleCollapse, collapseLabel, expandLabel, ariaLabel, className, }: SidebarNavProps): React.JSX.Element;
interface WorkspaceTopBarProps {
    title?: React.ReactNode;
    breadcrumbSlot?: React.ReactNode;
    searchSlot?: React.ReactNode;
    actionsSlot?: React.ReactNode;
    onOpenMobileMenu?: () => void;
    mobileMenuLabel?: string;
    className?: string;
}
declare function WorkspaceTopBar({ title, breadcrumbSlot, searchSlot, actionsSlot, onOpenMobileMenu, mobileMenuLabel, className, }: WorkspaceTopBarProps): React.JSX.Element;
interface BottomTabItem {
    id: string;
    label: string;
    href?: string;
    icon: React.ReactNode;
    badge?: string | number;
    active?: boolean;
    onClick?: () => void;
}
interface BottomTabBarProps {
    items: readonly BottomTabItem[];
    ariaLabel?: string;
    containedPreview?: boolean;
    className?: string;
}
/**
 * `<BottomTabBar />` (`@buenhyden/design-system/primitives/AppWorkspaceShell`)
 * Mobile web/app primary bottom navigation bar respecting `env(safe-area-inset-bottom)`
 * and enforcing `>= 44px` touch targets for up to 5 primary destinations.
 */
declare function BottomTabBar({ items, ariaLabel, containedPreview, className, }: BottomTabBarProps): React.JSX.Element | null;
interface DrawerSheetProps {
    open: boolean;
    onClose: () => void;
    title: string;
    kicker?: string;
    description?: string;
    side?: 'right' | 'left' | 'bottom';
    closeLabel?: string;
    footerSlot?: React.ReactNode;
    children: React.ReactNode;
}
/**
 * `<DrawerSheet />` (`@buenhyden/design-system/primitives/AppWorkspaceShell`)
 * Native Top-Layer `<dialog className="ds-native-modal ds-native-drawer" closedby="any">`
 * slide-over drawer sheet with `@starting-style` + `transition-behavior: allow-discrete`
 * transitions and zero `document.body.style.overflow` manipulation.
 */
declare function DrawerSheet({ open, onClose, title, kicker, description, side, closeLabel, footerSlot, children, }: DrawerSheetProps): React.JSX.Element;
interface AppWorkspaceShellProps {
    density?: WorkspaceDensity;
    skipToContentLabel?: string;
    sidebar?: React.ReactNode;
    topBar?: React.ReactNode;
    bottomTabBar?: React.ReactNode;
    containedPreview?: boolean;
    children: React.ReactNode;
    className?: string;
}
/**
 * `<AppWorkspaceShell />` (`@buenhyden/design-system/primitives/AppWorkspaceShell`)
 * Complete SaaS / Web-App layout shell pairing an accessible skip link, collapsible desktop
 * `SidebarNav`, `WorkspaceTopBar`, density-aware main canvas (`[data-density="compact"]`),
 * and optional mobile `BottomTabBar`.
 */
declare function AppWorkspaceShell({ density, skipToContentLabel, sidebar, topBar, bottomTabBar, containedPreview, children, className, }: AppWorkspaceShellProps): React.JSX.Element;

export { AppWorkspaceShell, type AppWorkspaceShellProps, BottomTabBar, type BottomTabBarProps, type BottomTabItem, DrawerSheet, type DrawerSheetProps, SidebarNav, type SidebarNavItem, type SidebarNavProps, type SidebarNavSection, WorkspaceTopBar, type WorkspaceTopBarProps };
