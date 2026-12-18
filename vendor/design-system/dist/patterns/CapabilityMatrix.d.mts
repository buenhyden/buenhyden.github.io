import React from 'react';

interface CapabilityMatrixItem {
    id: string;
    indexLabel: string;
    title: string;
    summary: string;
    stackItems: readonly string[];
    evidenceLabel?: string;
    ctaLabel?: string;
    href?: string;
}
interface CapabilityMatrixProps {
    items: readonly CapabilityMatrixItem[];
    columns?: 2 | 3;
    className?: string;
}
/**
 * `<CapabilityMatrix />` (`@buenhyden/design-system/patterns/CapabilityMatrix`)
 * Fine-pointer radial spotlight capability matrix (`--spot-x`, `--spot-y`) with
 * zero React state updates during pointer movement.
 */
declare function CapabilityMatrix({ items, columns, className, }: CapabilityMatrixProps): React.JSX.Element;

export { CapabilityMatrix, type CapabilityMatrixItem, type CapabilityMatrixProps };
