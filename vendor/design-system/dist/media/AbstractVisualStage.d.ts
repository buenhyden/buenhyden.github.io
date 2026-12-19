import React from 'react';

type AbstractVisualVariant = 'blueprint-grid' | 'topology-flow' | 'editorial-geometric' | 'workspace-aurora';
interface AbstractVisualConfig {
    variant: AbstractVisualVariant;
    /** Optional CSS variable or token override for the primary abstract accent (defaults to `var(--nb-category-accent, var(--nb-accent))`) */
    accentOverride?: string;
    /** Accessible description; when omitted, the visual renders as decorative (`aria-hidden="true"`) */
    label?: string;
    /** Enable subtle 2.5D depth response driven by ancestor `--p`, `--mx`, and `--my` CSS custom properties */
    parallaxDepth?: boolean;
}
type AbstractVisualSlot = AbstractVisualConfig | React.ReactNode;
interface AbstractVisualStageProps extends AbstractVisualConfig {
    className?: string;
}
declare function isAbstractVisualConfig(value: AbstractVisualSlot | undefined): value is AbstractVisualConfig;
/**
 * `<AbstractVisualStage />` (`@buenhyden/design-system/media/AbstractVisualStage`)
 * Zero-network (0 KB bitmap) parametric SVG/CSS abstract graphic stage driven strictly
 * by `--nb-*` semantic design tokens so all 3 skins and Daylight/Midnight modes adapt
 * instantaneously with zero asset reloads.
 */
declare function AbstractVisualStage({ variant, accentOverride, label, parallaxDepth, className, }: AbstractVisualStageProps): React.JSX.Element;
declare function renderAbstractVisualSlot(slot: AbstractVisualSlot | undefined, options?: {
    parallaxDepth?: boolean;
    className?: string;
}): React.ReactNode;

export { type AbstractVisualConfig, type AbstractVisualSlot, AbstractVisualStage, type AbstractVisualStageProps, type AbstractVisualVariant, AbstractVisualStage as default, isAbstractVisualConfig, renderAbstractVisualSlot };
