import React from 'react';
import { CategoryAccentId } from '../tokens.mjs';

interface SectionSubNavItem {
    id: string;
    label: string;
    href: string;
    active?: boolean;
    icon?: React.ReactNode;
    count?: number | string;
    categoryTone?: CategoryAccentId;
}
interface SectionSubNavProps {
    items: readonly SectionSubNavItem[];
    ariaLabel: string;
    trailingSlot?: React.ReactNode;
    onHoverHref?: (href: string) => void;
    className?: string;
}
/**
 * `<SectionSubNav />` (`@buenhyden/design-system/primitives/WayfindingNav`)
 * Connects sibling routes within an umbrella section (e.g. Profile `About / Projects / Skills`,
 * Enterprise `Overview / Solutions / Security`, or SaaS `Workspace / Pipelines / Settings`).
 */
declare function SectionSubNav({ items, ariaLabel, trailingSlot, onHoverHref, className, }: SectionSubNavProps): React.JSX.Element | null;
interface PaginationNavProps {
    currentPage: number;
    totalPages: number;
    totalItems?: number;
    pageSize?: number;
    onPageChange: (page: number) => void;
    scrollTargetId?: string;
    prevLabel?: string;
    nextLabel?: string;
    rangeSummary?: string;
    ariaLabel?: string;
    className?: string;
}
/**
 * `<PaginationNav />` (`@buenhyden/design-system/primitives/WayfindingNav`)
 * Scales from 2-page editorial lists to 100-page SaaS data tables via automatic
 * ellipsis windowing, tabular range summary, and optional smooth scroll-to-target.
 */
declare function PaginationNav({ currentPage, totalPages, totalItems, pageSize, onPageChange, scrollTargetId, prevLabel, nextLabel, rangeSummary, ariaLabel, className, }: PaginationNavProps): React.JSX.Element | null;
interface BreadcrumbTrailItem {
    id: string;
    label: string;
    href?: string;
    external?: boolean;
    isBackLink?: boolean;
}
interface BreadcrumbTrailProps {
    items: readonly BreadcrumbTrailItem[];
    ariaLabel?: string;
    trailingAction?: React.ReactNode;
    onHoverHref?: (href: string) => void;
    className?: string;
}
/**
 * `<BreadcrumbTrail />` (`@buenhyden/design-system/primitives/WayfindingNav`)
 * Unboxed typographic hierarchy bar (`← Parent / Section / Current`) with optional
 * right-aligned utility action (e.g. Copy Permalink, Export Spec).
 */
declare function BreadcrumbTrail({ items, ariaLabel, trailingAction, onHoverHref, className, }: BreadcrumbTrailProps): React.JSX.Element | null;

export { BreadcrumbTrail, type BreadcrumbTrailItem, type BreadcrumbTrailProps, PaginationNav, type PaginationNavProps, SectionSubNav, type SectionSubNavItem, type SectionSubNavProps };
