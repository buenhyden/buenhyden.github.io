import React from 'react';

type FeedbackTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
interface FeedbackBannerProps {
    tone?: FeedbackTone;
    statusLabel?: string;
    title: string;
    description?: string;
    action?: React.ReactNode;
    onDismiss?: () => void;
    dismissLabel?: string;
    className?: string;
}
/**
 * `<FeedbackBanner />` (`@buenhyden/design-system/primitives/FeedbackOverlays`)
 * Uses all-around 1px hairline framing (NEVER thick left accent borders) and
 * pairs an explicit icon + status text label + semantic status color tokens
 * so state is never conveyed by hue alone.
 */
declare function FeedbackBanner({ tone, statusLabel, title, description, action, onDismiss, dismissLabel, className, }: FeedbackBannerProps): React.JSX.Element;
interface EmptyStatePanelProps {
    kicker?: string;
    title: string;
    description?: string;
    icon?: React.ReactNode;
    resetLabel?: string;
    onReset?: () => void;
    secondaryAction?: React.ReactNode;
    suggestionsSlot?: React.ReactNode;
    className?: string;
}
/**
 * `<EmptyStatePanel />` (`@buenhyden/design-system/primitives/FeedbackOverlays`)
 * Structured empty/zero-match recovery surface for archive hubs, project matrices,
 * and SaaS data consoles.
 */
declare function EmptyStatePanel({ kicker, title, description, icon, resetLabel, onReset, secondaryAction, suggestionsSlot, className, }: EmptyStatePanelProps): React.JSX.Element;
interface FloatingToastProps {
    message: string | null;
    icon?: React.ReactNode;
    actionLabel?: string;
    onAction?: () => void;
    onDismiss?: () => void;
    position?: 'bottom-center' | 'bottom-right';
    inlinePreview?: boolean;
}
/**
 * `<FloatingToast />` (`@buenhyden/design-system/primitives/FeedbackOverlays`)
 * Tier-1 floating glass feedback toast (`role="status" aria-live="polite"`) rendered
 * in the native Top Layer (`popover="manual"`) when floating, avoiding z-index battles.
 */
declare function FloatingToast({ message, icon, actionLabel, onAction, onDismiss, position, inlinePreview, }: FloatingToastProps): React.JSX.Element | null;
interface SkeletonBlockProps {
    variant?: 'card' | 'prose' | 'table-row' | 'media';
    lines?: number;
    aspectRatio?: string;
    className?: string;
}
declare function SkeletonBlock({ variant, lines, aspectRatio, className, }: SkeletonBlockProps): React.JSX.Element;
interface ModalDialogShellProps {
    open: boolean;
    onClose: () => void;
    title: string;
    kicker?: string;
    description?: string;
    closeLabel?: string;
    maxWidthClass?: string;
    footerSlot?: React.ReactNode;
    children: React.ReactNode;
}
/**
 * `<ModalDialogShell />` (`@buenhyden/design-system/primitives/FeedbackOverlays`)
 * Native top-layer `<dialog>` modal (`showModal()`, `closedby="any"` with pointer bounding-box
 * light-dismiss fallback, native `inert` backdrop, `overscroll-behavior: contain`, and zero body scroll lock CLS).
 */
declare function ModalDialogShell({ open, onClose, title, kicker, description, closeLabel, maxWidthClass, footerSlot, children, }: ModalDialogShellProps): React.JSX.Element;
type StatusBadgeTone = 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'danger';
interface StatusBadgeProps {
    children: React.ReactNode;
    tone?: StatusBadgeTone;
    size?: 'sm' | 'md';
    showDot?: boolean;
    icon?: React.ReactNode;
    className?: string;
}
/**
 * `<StatusBadge />` (`@buenhyden/design-system/primitives/FeedbackOverlays`)
 * WCAG AA semantic status pill (`>= 12px`, sentence case, optional leading dot or icon).
 */
declare function StatusBadge({ children, tone, size, showDot, icon, className, }: StatusBadgeProps): React.JSX.Element;
interface ProgressBarProps {
    value: number;
    max?: number;
    label?: string;
    ariaLabel?: string;
    showValue?: boolean;
    tone?: 'accent' | 'info' | 'success' | 'warning' | 'danger';
    size?: 'sm' | 'md';
    className?: string;
}
/**
 * `<ProgressBar />` (`@buenhyden/design-system/primitives/FeedbackOverlays`)
 * Accessible determinate progress bar (`role="progressbar"`) with `tabular-nums` readout.
 */
declare function ProgressBar({ value, max, label, ariaLabel, showValue, tone, size, className, }: ProgressBarProps): React.JSX.Element;

export { EmptyStatePanel, type EmptyStatePanelProps, FeedbackBanner, type FeedbackBannerProps, type FeedbackTone, FloatingToast, type FloatingToastProps, ModalDialogShell, type ModalDialogShellProps, ProgressBar, type ProgressBarProps, SkeletonBlock, type SkeletonBlockProps, StatusBadge, type StatusBadgeProps, type StatusBadgeTone };
