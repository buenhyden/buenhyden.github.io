import React from 'react';
import { CategoryId } from '../tokens.mjs';

interface OverlappingDeckProps {
    id?: string;
    categoryScope?: CategoryId | 'all';
    overlapClass?: string;
    className?: string;
    children: React.ReactNode;
}
/**
 * Canonical Overlapping Spatial Deck (`-mt-8 sm:-mt-10 lg:-mt-12 relative z-20 mx-auto max-w-6xl px-4 sm:px-6`)
 * Enforces universal outer shell width (`max-w-6xl mx-auto px-4 sm:px-6`) wrapping the single
 * floating Tier-1 glass container (`p-5 sm:p-8 lg:p-10`).
 */
declare function OverlappingDeck({ id, categoryScope, overlapClass, className, children, }: OverlappingDeckProps): React.JSX.Element;

export { OverlappingDeck };
