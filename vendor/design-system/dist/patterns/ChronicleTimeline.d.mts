import React from 'react';

interface TimelineItemData {
    period: string;
    role: string;
    context: string;
    summary: string;
    highlights: readonly string[];
}
interface ChronicleTimelineProps {
    items: readonly TimelineItemData[];
    className?: string;
}
/**
 * `<ChronicleTimeline />` (`@buenhyden/design-system/patterns/ChronicleTimeline`)
 * Clean vertical milestone timeline enforcing Tier-2 flat hairline surfaces
 * (`border border-rim bg-canvas-subtle/50 shadow-none`), tabular period numerals,
 * and unboxed `·` highlight separators.
 */
declare function ChronicleTimeline({ items, className, }: ChronicleTimelineProps): React.JSX.Element;
/** Backwards-compatible alias */
declare const SpatialTimeline: typeof ChronicleTimeline;

export { ChronicleTimeline, type ChronicleTimelineProps, SpatialTimeline, type TimelineItemData };
