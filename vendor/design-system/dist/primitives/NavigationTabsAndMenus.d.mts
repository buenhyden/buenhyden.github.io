import React from 'react';

interface TabPanelItem {
    id: string;
    label: string;
    icon?: React.ReactNode;
    badge?: string | number;
    disabled?: boolean;
    content: React.ReactNode;
}
interface TabsPanelGroupProps {
    items: readonly TabPanelItem[];
    value?: string;
    defaultValue?: string;
    onChange?: (nextId: string) => void;
    ariaLabel: string;
    variant?: 'underline' | 'segmented';
    className?: string;
}
/**
 * `<TabsPanelGroup />` (`@buenhyden/design-system/primitives/NavigationTabsAndMenus`)
 * WAI-ARIA `tablist` / `tab` / `tabpanel` primitive with `ArrowLeft`, `ArrowRight`,
 * `Home`, and `End` Roving TabIndex keyboard navigation.
 */
declare function TabsPanelGroup({ items, value, defaultValue, onChange, ariaLabel, variant, className, }: TabsPanelGroupProps): React.JSX.Element | null;
interface PopoverTooltipProps {
    content: React.ReactNode;
    children: React.ReactNode;
    placement?: 'top' | 'bottom';
    triggerAriaLabel?: string;
    className?: string;
}
/**
 * `<PopoverTooltip />` (`@buenhyden/design-system/primitives/NavigationTabsAndMenus`)
 * Native Top-Layer `popover="auto"` tooltip with viewport edge flip clamping,
 * accessible via hover, keyboard focus, or tap/click without z-index stacking hacks.
 */
declare function PopoverTooltip({ content, children, placement, triggerAriaLabel, className, }: PopoverTooltipProps): React.JSX.Element;
interface ActionDropdownMenuItem {
    id: string;
    label: string;
    description?: string;
    icon?: React.ReactNode;
    shortcut?: string;
    href?: string;
    tone?: 'default' | 'danger';
    disabled?: boolean;
    onSelect?: () => void;
}
interface ActionDropdownMenuProps {
    label: string;
    items: readonly ActionDropdownMenuItem[];
    align?: 'start' | 'end';
    leadingIcon?: React.ReactNode;
    ariaLabel?: string;
    className?: string;
}
/**
 * `<ActionDropdownMenu />` (`@buenhyden/design-system/primitives/NavigationTabsAndMenus`)
 * Native Top-Layer `popover="auto"` dropdown menu with viewport edge flip clamping,
 * `ArrowDown`/`ArrowUp`/`Home`/`End`/`Escape` focus control, and destructive item styling.
 */
declare function ActionDropdownMenu({ label, items, align, leadingIcon, ariaLabel, className, }: ActionDropdownMenuProps): React.JSX.Element;

export { ActionDropdownMenu, type ActionDropdownMenuItem, type ActionDropdownMenuProps, PopoverTooltip, type PopoverTooltipProps, type TabPanelItem, TabsPanelGroup, type TabsPanelGroupProps };
