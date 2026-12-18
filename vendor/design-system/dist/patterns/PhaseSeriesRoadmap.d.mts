import React from 'react';
import { CategoryAccentId } from '../tokens.mjs';

interface PhaseRoadmapSlotEntry {
    id: string;
    code?: string;
    milestone?: string;
    title: string;
    summary?: string;
    date?: string;
    metaRight?: string;
    href?: string;
}
interface PhaseRoadmapStep {
    id: string;
    stepNumberLabel: string;
    phaseTitle: string;
    entries: readonly PhaseRoadmapSlotEntry[];
    emptyPlaceholder?: string;
}
interface PhaseSeriesRoadmapGroup {
    id: string;
    kicker?: string;
    title: string;
    subtitle?: string;
    progressSummary?: string;
    primaryHref?: string;
    primaryCtaLabel?: string;
    categoryTone?: CategoryAccentId;
    steps: readonly PhaseRoadmapStep[];
}
interface PhaseSeriesRoadmapProps {
    groups: readonly PhaseSeriesRoadmapGroup[];
    onHoverHref?: (href: string) => void;
    className?: string;
}
/**
 * `<PhaseSeriesRoadmap />` (`@buenhyden/design-system/patterns/PhaseSeriesRoadmap`)
 * Connected multi-phase horizontal series & delivery roadmap (`Phase 01 -> 02 -> 03 -> 04`)
 * designed for making logs, enterprise implementation milestones, and SaaS product roadmaps.
 */
declare function PhaseSeriesRoadmap({ groups, onHoverHref, className, }: PhaseSeriesRoadmapProps): React.JSX.Element | null;

export { type PhaseRoadmapSlotEntry, type PhaseRoadmapStep, PhaseSeriesRoadmap, type PhaseSeriesRoadmapGroup, type PhaseSeriesRoadmapProps };
