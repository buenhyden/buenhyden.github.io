import React from 'react';

interface CommandPaletteItem {
    id: string;
    groupId: string;
    title: string;
    subtitle?: string;
    badge?: string;
    href?: string;
    icon?: React.ReactNode;
}
interface CommandPaletteGroup {
    id: string;
    label: string;
}
interface CommandPaletteModalProps {
    open: boolean;
    onClose: () => void;
    query: string;
    onQueryChange: (nextQuery: string) => void;
    items: readonly CommandPaletteItem[];
    groups: readonly CommandPaletteGroup[];
    onSelectItem: (item: CommandPaletteItem) => void;
    allScopeLabel?: string;
    placeholder?: string;
    resetLabel?: string;
    recentSearches?: readonly string[];
    recentLabel?: string;
    clearRecentLabel?: string;
    onSelectRecent?: (term: string) => void;
    onRemoveRecent?: (term: string) => void;
    onClearRecent?: () => void;
    noResultsTitle?: (query: string) => string;
    noResultsHint?: string;
    emptyRecoverySlot?: React.ReactNode;
    footerLeftHint?: string;
    footerRightSummary?: string;
    ariaLabel?: string;
    inputAriaLabel?: string;
    closeLabel?: string;
    removeRecentLabel?: (term: string) => string;
}
/**
 * `<CommandPaletteModal />` (`@buenhyden/design-system/patterns/CommandPaletteModal`)
 * Domain-agnostic `⌘K` Command Search Palette with scope filtering, keyboard
 * ArrowUp/ArrowDown/Enter navigation, recent query chips, and zero-result recovery.
 */
declare function CommandPaletteModal({ open, onClose, query, onQueryChange, items, groups, onSelectItem, allScopeLabel, placeholder, resetLabel, recentSearches, recentLabel, clearRecentLabel, onSelectRecent, onRemoveRecent, onClearRecent, noResultsTitle, noResultsHint, emptyRecoverySlot, footerLeftHint, footerRightSummary, ariaLabel, inputAriaLabel, closeLabel, removeRecentLabel, }: CommandPaletteModalProps): React.JSX.Element;

export { type CommandPaletteGroup, type CommandPaletteItem, CommandPaletteModal, type CommandPaletteModalProps };
