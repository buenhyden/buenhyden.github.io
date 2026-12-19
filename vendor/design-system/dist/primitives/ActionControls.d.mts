import React from 'react';
import { CategoryAccentId } from '../tokens.mjs';

type ActionButtonVariant = 'primary' | 'secondary' | 'ghost' | 'glass' | 'accent' | 'danger';
type ActionButtonSize = 'sm' | 'md' | 'lg';
interface ActionButtonProps {
    children: React.ReactNode;
    variant?: ActionButtonVariant;
    size?: ActionButtonSize;
    shape?: 'rounded' | 'pill';
    href?: string;
    external?: boolean;
    onHoverHref?: (href: string) => void;
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
    loading?: boolean;
    leadingIcon?: React.ReactNode;
    trailingIcon?: React.ReactNode;
    fullWidth?: boolean;
    ariaLabel?: string;
    categoryTone?: CategoryAccentId;
    onClick?: (e: React.MouseEvent<HTMLElement>) => void;
    className?: string;
}
/**
 * `<ActionButton />` (`@buenhyden/design-system/primitives/ActionControls`)
 * Enforces 1:2 vertical-to-horizontal padding ratio, single-line label discipline
 * (`whitespace-nowrap shrink-0`), WCAG AA focus-visible rings, and dual button/link polymorphism.
 */
declare function ActionButton({ children, variant, size, shape, href, external, onHoverHref, type, disabled, loading, leadingIcon, trailingIcon, fullWidth, ariaLabel, categoryTone, onClick, className, }: ActionButtonProps): React.JSX.Element;
interface SegmentedControlOption<T extends string = string> {
    value: T;
    label: string;
    count?: number | string;
    icon?: React.ReactNode;
    disabled?: boolean;
    categoryTone?: CategoryAccentId;
}
interface SegmentedControlProps<T extends string = string> {
    options: readonly SegmentedControlOption<T>[];
    value: T;
    onChange: (nextValue: T) => void;
    ariaLabel: string;
    size?: 'sm' | 'md';
    tone?: 'ink' | 'accent' | 'category';
    scrollable?: boolean;
    className?: string;
}
/**
 * `<SegmentedControl />` (`@buenhyden/design-system/primitives/ActionControls`)
 * Functional segmented filter / view-mode switcher adhering to single-line tab discipline
 * and tabular numeric badges.
 */
declare function SegmentedControl<T extends string = string>({ options, value, onChange, ariaLabel, size, tone, scrollable, className, }: SegmentedControlProps<T>): React.JSX.Element;
interface FilterChipOption {
    id: string;
    label: string;
    count?: number;
    prefix?: string;
    categoryTone?: CategoryAccentId;
}
interface FilterChipBarProps {
    label?: string;
    options: readonly FilterChipOption[];
    selectedIds: readonly string[];
    onToggle: (id: string) => void;
    onClearAll?: () => void;
    allLabel?: string;
    clearLabel?: string;
    collapseThreshold?: number;
    visibleWhenCollapsed?: number;
    expandLabel?: (totalCount: number) => string;
    collapseLabel?: string;
    tone?: 'ink' | 'accent' | 'category';
    className?: string;
}
/**
 * `<FilterChipBar />` (`@buenhyden/design-system/primitives/ActionControls`)
 * Deduplicated facet & `#keyword` filter strip with built-in progressive disclosure
 * (`collapseThreshold`) so large tag sets never create duplicate sub-tabs.
 */
declare function FilterChipBar({ label, options, selectedIds, onToggle, onClearAll, allLabel, clearLabel, collapseThreshold, visibleWhenCollapsed, expandLabel, collapseLabel, tone, className, }: FilterChipBarProps): React.JSX.Element | null;

export { ActionButton, type ActionButtonProps, type ActionButtonSize, type ActionButtonVariant, FilterChipBar, type FilterChipBarProps, type FilterChipOption, SegmentedControl, type SegmentedControlOption, type SegmentedControlProps };
