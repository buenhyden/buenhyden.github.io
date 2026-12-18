import React from 'react';

interface CanonicalShellProps {
    /** Outer wrapper tag (`div` for inner keyline containers, `section` for semantic bands) */
    as?: 'div' | 'section';
    /** Adds inner horizontal inset (`px-4 sm:px-6`) matching the floating navbar & deck keyline */
    innerKeylinePadding?: boolean;
    /** Optional skip-to-content accessibility anchor text when wrapping full page chrome */
    skipToContentLabel?: string;
    skipTargetId?: string;
    /** Optional subtle fixed 35mm film grain overlay */
    showFilmGrain?: boolean;
    header?: React.ReactNode;
    footer?: React.ReactNode;
    className?: string;
    children: React.ReactNode;
}
/**
 * `<CanonicalShell />` (`@buenhyden/design-system/primitives/CanonicalShell`)
 * Enforces the universal `max-w-6xl mx-auto px-4 sm:px-6` alignment contract across
 * headers, overlapping decks, content bands, and footers.
 */
declare function CanonicalShell({ as: Component, innerKeylinePadding, skipToContentLabel, skipTargetId, showFilmGrain, header, footer, className, children, }: CanonicalShellProps): React.JSX.Element;

export { CanonicalShell, type CanonicalShellProps };
