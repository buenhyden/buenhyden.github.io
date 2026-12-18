import React from 'react';

interface LocaleSwitcherOption {
    code: string;
    short: string;
    label: string;
    /** Optional entry/document count for strict per-locale edition visibility */
    count?: number;
}
interface LocaleSwitcherProps {
    locales: readonly LocaleSwitcherOption[];
    activeLocale: string;
    onSelectLocale: (code: string) => void;
    ariaLabel?: string;
    variant?: 'dropdown' | 'segmented';
    /** Optional controlled open state for parent mutual-exclusion dropdown coordination */
    open?: boolean;
    onOpenChange?: (nextOpen: boolean) => void;
    className?: string;
}
/**
 * `<LocaleSwitcher />` (`@buenhyden/design-system/primitives/LocaleSwitcher`)
 * Domain-agnostic locale edition selector using semantic disclosure list semantics
 * (`<ul>` + `aria-current`) and native Top-Layer `popover="auto"` light-dismiss.
 */
declare function LocaleSwitcher({ locales, activeLocale, onSelectLocale, ariaLabel, variant, open: controlledOpen, onOpenChange, className, }: LocaleSwitcherProps): React.JSX.Element | null;

export { LocaleSwitcher, type LocaleSwitcherOption, type LocaleSwitcherProps };
