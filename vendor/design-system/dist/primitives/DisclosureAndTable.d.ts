import React from 'react';

interface AccordionItemData {
    id: string;
    title: string;
    kicker?: string;
    metaBadge?: string;
    content: React.ReactNode;
}
interface AccordionGroupProps {
    items: readonly AccordionItemData[];
    allowMultiple?: boolean;
    defaultOpenIds?: readonly string[];
    className?: string;
}
/**
 * `<AccordionGroup />` (`@buenhyden/design-system/primitives/DisclosureAndTable`)
 * Native `<details>` / `<summary>` disclosure group so collapsed content remains
 * searchable via browser Find-in-page (`Ctrl/Cmd+F`), crawlable, and deep-linkable,
 * with `<details name>` mutual exclusivity (plus a `toggle` fallback) and intrinsic-size CSS animation.
 */
declare function AccordionGroup({ items, allowMultiple, defaultOpenIds, className, }: AccordionGroupProps): React.JSX.Element | null;
interface DataSpecColumn<Row = Record<string, unknown>> {
    key: (keyof Row & string) | string;
    header: string;
    align?: 'left' | 'right' | 'center';
    mono?: boolean;
    numeric?: boolean;
    nowrap?: boolean;
    renderCell?: (row: Row, rowIndex: number) => React.ReactNode;
}
interface DataSpecTableProps<Row = Record<string, unknown>> {
    title?: string;
    metaRight?: React.ReactNode;
    caption?: string;
    columns: readonly DataSpecColumn<Row>[];
    rows: readonly Row[];
    getRowKey: (row: Row, index: number) => string;
    emptyMessage?: string;
    minWidthClass?: string;
    className?: string;
}
/**
 * `<DataSpecTable />` (`@buenhyden/design-system/primitives/DisclosureAndTable`)
 * Hairline-framed data & specification table enforcing `tabular-nums` alignment
 * on numeric/metric columns and responsive horizontal scroll containment.
 */
declare function DataSpecTable<Row = Record<string, unknown>>({ title, metaRight, caption, columns, rows, getRowKey, emptyMessage, minWidthClass, className, }: DataSpecTableProps<Row>): React.JSX.Element;

export { AccordionGroup, type AccordionGroupProps, type AccordionItemData, type DataSpecColumn, DataSpecTable, type DataSpecTableProps };
