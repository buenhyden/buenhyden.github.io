import React from 'react';
import { FeedbackTone } from '../primitives/FeedbackOverlays.mjs';
import { SelectFieldOption } from '../primitives/FormFields.mjs';

interface KpiMetricItem {
    id: string;
    value: string;
    unit?: string;
    label: string;
    caption?: string;
    delta?: string;
    tone?: 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'danger';
}
interface KpiMetricStripProps {
    kicker?: string;
    title?: string;
    items: readonly KpiMetricItem[];
    columns?: 2 | 3 | 4;
    surfaceTier?: 'tier-1' | 'tier-2';
    className?: string;
}
/**
 * `<KpiMetricStrip />` (`@buenhyden/design-system/patterns/BusinessConversionSuite`)
 * 2-to-4 column `tabular-nums` quantitative proof strip for corporate & engineering sites.
 */
declare function KpiMetricStrip({ kicker, title, items, columns, surfaceTier, className, }: KpiMetricStripProps): React.JSX.Element | null;
interface ServicePackageItem {
    id: string;
    kicker?: string;
    title: string;
    summary: string;
    badge?: string;
    metaLabel?: string;
    deliverables: readonly string[];
    recommendedFor?: string;
    highlighted?: boolean;
    ctaSlot?: React.ReactNode;
}
interface ServicePackageGridProps {
    kicker?: string;
    title?: string;
    description?: string;
    items: readonly ServicePackageItem[];
    recommendedPrefix?: string;
    className?: string;
}
/**
 * `<ServicePackageGrid />` (`@buenhyden/design-system/patterns/BusinessConversionSuite`)
 * Tier-1/Tier-2 service offering comparison grid with scope checklist, recommended audience
 * metadata, and injectable CTA slots.
 */
declare function ServicePackageGrid({ kicker, title, description, items, recommendedPrefix, className, }: ServicePackageGridProps): React.JSX.Element | null;
interface ProcessStepItem {
    id: string;
    stepNumber?: string;
    title: string;
    description: string;
    duration?: string;
    deliverables?: readonly string[];
}
interface ProcessStepFlowProps {
    kicker?: string;
    title?: string;
    description?: string;
    steps: readonly ProcessStepItem[];
    className?: string;
}
/**
 * `<ProcessStepFlow />` (`@buenhyden/design-system/patterns/BusinessConversionSuite`)
 * Semantic ordered-list (`<ol>`) delivery process strip with tabular step indices,
 * duration metadata, and deliverable tags.
 */
declare function ProcessStepFlow({ kicker, title, description, steps, className, }: ProcessStepFlowProps): React.JSX.Element | null;
interface InquiryFormPayload {
    name: string;
    email: string;
    organization: string;
    inquiryType: string;
    message: string;
    consentAccepted: boolean;
}
interface InquiryFormLabels {
    nameLabel?: string;
    namePlaceholder?: string;
    emailLabel?: string;
    emailPlaceholder?: string;
    organizationLabel?: string;
    organizationPlaceholder?: string;
    optionalTag?: string;
    inquiryTypeLabel?: string;
    messageLabel?: string;
    messagePlaceholder?: string;
    consentLabel?: string;
    consentHint?: string;
    submitLabel?: string;
    submittingLabel?: string;
    validationErrorTitle?: string;
    validationErrorDescription?: string;
    consentRequiredError?: string;
    successTitle?: string;
    successDescription?: string;
}
interface InquiryFormSectionProps {
    kicker?: string;
    title?: string;
    description?: string;
    inquiryTypes?: readonly SelectFieldOption<string>[];
    labels?: InquiryFormLabels;
    onSubmit?: (payload: InquiryFormPayload) => void | Promise<void>;
    externalStatus?: {
        tone: FeedbackTone;
        title: string;
        description?: string;
    } | null;
    className?: string;
}
/**
 * `<InquiryFormSection />` (`@buenhyden/design-system/patterns/BusinessConversionSuite`)
 * Domain-neutral project inquiry form composing `TextField`, `SelectField`, `TextareaField`,
 * accessible privacy consent checkbox (`>= 44px`), `ActionButton`, and semantic `FeedbackBanner`.
 */
declare function InquiryFormSection({ kicker, title, description, inquiryTypes, labels, onSubmit, externalStatus, className, }: InquiryFormSectionProps): React.JSX.Element;

export { type InquiryFormLabels, type InquiryFormPayload, InquiryFormSection, type InquiryFormSectionProps, type KpiMetricItem, KpiMetricStrip, type KpiMetricStripProps, ProcessStepFlow, type ProcessStepFlowProps, type ProcessStepItem, ServicePackageGrid, type ServicePackageGridProps, type ServicePackageItem };
