"use client";
import { ActionButton } from './chunk-WV7YM6AP.js';
import { TextField, SelectField, TextareaField } from './chunk-OV2D4GII.js';
import { FeedbackBanner } from './chunk-FS5AJJL5.js';
import { cn } from './chunk-SRIJKALI.js';
import { useId, useState } from 'react';
import { Check, Clock, Send } from 'lucide-react';
import { jsxs, jsx } from 'react/jsx-runtime';

var KPI_TONE_CLASSES = {
  neutral: "border-rim bg-surface text-ink-secondary",
  accent: "border-accent/35 bg-accent-soft text-accent",
  info: "border-info-rim bg-info-soft text-info",
  success: "border-success-rim bg-success-soft text-success",
  warning: "border-warning-rim bg-warning-soft text-warning",
  danger: "border-danger-rim bg-danger-soft text-danger"
};
function KpiMetricStrip({
  kicker,
  title,
  items,
  columns = 4,
  surfaceTier = "tier-2",
  className
}) {
  if (items.length === 0) return null;
  const gridClass = columns === 2 ? "sm:grid-cols-2" : columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4";
  const cardSurface = surfaceTier === "tier-1" ? "rounded-2xl border border-rim bg-surface/94 shadow-elevation backdrop-blur-xl" : "rounded-2xl border border-rim bg-canvas-subtle/50 shadow-none";
  return /* @__PURE__ */ jsxs("section", { className: cn("w-full space-y-4", className), children: [
    (kicker || title) && /* @__PURE__ */ jsxs("div", { children: [
      kicker && /* @__PURE__ */ jsx("p", { className: "font-mono text-xs font-medium text-accent", children: kicker }),
      title && /* @__PURE__ */ jsx("h2", { className: "mt-1 break-keep font-serif text-xl font-semibold text-ink sm:text-2xl [text-wrap:balance]", children: title })
    ] }),
    /* @__PURE__ */ jsx("div", { className: cn("grid grid-cols-1 gap-4", gridClass), children: items.map((item) => /* @__PURE__ */ jsxs("div", { className: cn(cardSurface, "p-5"), children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-2", children: [
        /* @__PURE__ */ jsx("p", { className: "font-mono text-xs font-medium text-ink-muted", children: item.label }),
        item.delta && /* @__PURE__ */ jsx(
          "span",
          {
            className: cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium tabular-nums whitespace-nowrap",
              KPI_TONE_CLASSES[item.tone ?? "accent"]
            ),
            children: item.delta
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mt-3 flex items-baseline gap-1.5", children: [
        /* @__PURE__ */ jsx("span", { className: "font-mono text-2xl font-semibold tracking-tight tabular-nums text-ink sm:text-3xl", children: item.value }),
        item.unit && /* @__PURE__ */ jsx("span", { className: "font-mono text-xs font-medium text-accent", children: item.unit })
      ] }),
      item.caption && /* @__PURE__ */ jsx("p", { className: "mt-2 text-xs leading-relaxed text-ink-secondary", children: item.caption })
    ] }, item.id)) })
  ] });
}
function ServicePackageGrid({
  kicker,
  title,
  description,
  items,
  recommendedPrefix = "Recommended for",
  className
}) {
  if (items.length === 0) return null;
  const gridClass = items.length === 1 ? "grid-cols-1" : items.length === 2 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 lg:grid-cols-3";
  return /* @__PURE__ */ jsxs("section", { className: cn("w-full space-y-6", className), children: [
    (kicker || title || description) && /* @__PURE__ */ jsxs("div", { className: "max-w-3xl", children: [
      kicker && /* @__PURE__ */ jsx("p", { className: "font-mono text-xs font-medium text-accent", children: kicker }),
      title && /* @__PURE__ */ jsx("h2", { className: "mt-1.5 break-keep font-serif text-2xl font-semibold text-ink [text-wrap:balance]", children: title }),
      description && /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm leading-relaxed text-ink-secondary", children: description })
    ] }),
    /* @__PURE__ */ jsx("div", { className: cn("grid gap-5", gridClass), children: items.map((pkg) => /* @__PURE__ */ jsxs(
      "article",
      {
        className: cn(
          "flex h-full flex-col justify-between rounded-2xl border p-6",
          pkg.highlighted ? "border-accent/55 bg-surface/94 shadow-elevation backdrop-blur-xl" : "border-rim bg-canvas-subtle/50 shadow-none"
        ),
        children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
              pkg.kicker && /* @__PURE__ */ jsx("span", { className: "font-mono text-xs font-medium text-accent", children: pkg.kicker }),
              pkg.badge && /* @__PURE__ */ jsx("span", { className: "inline-flex items-center rounded-full border border-accent/40 bg-accent-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-accent", children: pkg.badge })
            ] }),
            /* @__PURE__ */ jsx("h3", { className: "mt-3 break-keep font-serif text-xl font-semibold text-ink [text-wrap:balance]", children: pkg.title }),
            pkg.metaLabel && /* @__PURE__ */ jsx("p", { className: "mt-1.5 font-mono text-xs tabular-nums text-ink-muted", children: pkg.metaLabel }),
            /* @__PURE__ */ jsx("p", { className: "mt-3 text-sm leading-relaxed text-ink-secondary", children: pkg.summary }),
            /* @__PURE__ */ jsx("ul", { className: "mt-5 space-y-2.5 border-t border-rim pt-5 text-xs text-ink sm:text-[13px]", children: pkg.deliverables.map((deliverable, idx) => /* @__PURE__ */ jsxs("li", { className: "flex items-start gap-2.5", children: [
              /* @__PURE__ */ jsx(
                Check,
                {
                  "aria-hidden": "true",
                  className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                }
              ),
              /* @__PURE__ */ jsx("span", { className: "leading-relaxed", children: deliverable })
            ] }, idx)) })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "mt-6 space-y-4 border-t border-rim pt-5", children: [
            pkg.recommendedFor && /* @__PURE__ */ jsxs("p", { className: "text-xs leading-relaxed text-ink-muted", children: [
              /* @__PURE__ */ jsxs("span", { className: "font-mono font-medium text-ink-secondary", children: [
                recommendedPrefix,
                ":",
                " "
              ] }),
              pkg.recommendedFor
            ] }),
            pkg.ctaSlot && /* @__PURE__ */ jsx("div", { children: pkg.ctaSlot })
          ] })
        ]
      },
      pkg.id
    )) })
  ] });
}
function ProcessStepFlow({
  kicker,
  title,
  description,
  steps,
  className
}) {
  if (steps.length === 0) return null;
  const gridClass = steps.length <= 2 ? "md:grid-cols-2" : steps.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2 lg:grid-cols-4";
  return /* @__PURE__ */ jsxs("section", { className: cn("w-full space-y-6", className), children: [
    (kicker || title || description) && /* @__PURE__ */ jsxs("div", { className: "max-w-3xl", children: [
      kicker && /* @__PURE__ */ jsx("p", { className: "font-mono text-xs font-medium text-accent", children: kicker }),
      title && /* @__PURE__ */ jsx("h2", { className: "mt-1.5 break-keep font-serif text-2xl font-semibold text-ink [text-wrap:balance]", children: title }),
      description && /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm leading-relaxed text-ink-secondary", children: description })
    ] }),
    /* @__PURE__ */ jsx("ol", { className: cn("grid grid-cols-1 gap-4", gridClass), children: steps.map((step, idx) => {
      const displayNum = step.stepNumber ?? String(idx + 1).padStart(2, "0");
      return /* @__PURE__ */ jsxs(
        "li",
        {
          className: "flex flex-col justify-between rounded-2xl border border-rim bg-canvas-subtle/50 p-5 shadow-none",
          children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2 border-b border-rim pb-3", children: [
                /* @__PURE__ */ jsx("span", { className: "font-mono text-xs font-semibold tabular-nums text-accent", children: displayNum }),
                step.duration && /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 font-mono text-xs tabular-nums text-ink-muted", children: [
                  /* @__PURE__ */ jsx(Clock, { "aria-hidden": "true", className: "h-3 w-3 shrink-0" }),
                  /* @__PURE__ */ jsx("span", { children: step.duration })
                ] })
              ] }),
              /* @__PURE__ */ jsx("h3", { className: "mt-3.5 break-keep font-serif text-base font-semibold text-ink sm:text-lg", children: step.title }),
              /* @__PURE__ */ jsx("p", { className: "mt-2 text-xs leading-relaxed text-ink-secondary sm:text-[13px]", children: step.description })
            ] }),
            step.deliverables && step.deliverables.length > 0 && /* @__PURE__ */ jsx("div", { className: "mt-4 flex flex-wrap gap-1.5 border-t border-rim pt-3.5", children: step.deliverables.map((tag) => /* @__PURE__ */ jsx(
              "span",
              {
                className: "rounded-md border border-rim bg-surface px-2 py-0.5 font-mono text-xs text-ink-secondary",
                children: tag
              },
              tag
            )) })
          ]
        },
        step.id
      );
    }) })
  ] });
}
var DEFAULT_INQUIRY_TYPES = [
  { value: "architecture", label: "Architecture & System Consulting" },
  { value: "product", label: "Product / Web Engineering" },
  { value: "design-system", label: "Design System & Frontend Governance" },
  { value: "other", label: "General Inquiry" }
];
function InquiryFormSection({
  kicker,
  title = "Project Inquiry",
  description = "Share your scope, timeline, and engineering constraints.",
  inquiryTypes = DEFAULT_INQUIRY_TYPES,
  labels,
  onSubmit,
  externalStatus = null,
  className
}) {
  const consentId = useId();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [inquiryType, setInquiryType] = useState(
    inquiryTypes[0]?.value ?? "general"
  );
  const [message, setMessage] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [internalStatus, setInternalStatus] = useState(null);
  const l = {
    nameLabel: labels?.nameLabel ?? "Name",
    namePlaceholder: labels?.namePlaceholder ?? "Alex Kim",
    emailLabel: labels?.emailLabel ?? "Work Email",
    emailPlaceholder: labels?.emailPlaceholder ?? "alex@example.com",
    organizationLabel: labels?.organizationLabel ?? "Organization",
    organizationPlaceholder: labels?.organizationPlaceholder ?? "Company or team name",
    optionalTag: labels?.optionalTag ?? "Optional",
    inquiryTypeLabel: labels?.inquiryTypeLabel ?? "Inquiry Track",
    messageLabel: labels?.messageLabel ?? "Project Scope & Context",
    messagePlaceholder: labels?.messagePlaceholder ?? "Outline your current stack, goals, and target schedule...",
    consentLabel: labels?.consentLabel ?? "I consent to storing the submitted details solely to respond to this inquiry.",
    consentHint: labels?.consentHint ?? "Submitted data is never shared with third parties.",
    submitLabel: labels?.submitLabel ?? "Submit Inquiry",
    submittingLabel: labels?.submittingLabel ?? "Submitting...",
    validationErrorTitle: labels?.validationErrorTitle ?? "Please review required fields",
    validationErrorDescription: labels?.validationErrorDescription ?? "Complete your name, valid email address, project details, and privacy consent.",
    consentRequiredError: labels?.consentRequiredError ?? "Privacy consent is required to continue.",
    successTitle: labels?.successTitle ?? "Inquiry recorded",
    successDescription: labels?.successDescription ?? "Thank you. Your inquiry payload has been captured for review."
  };
  const activeStatus = externalStatus ?? internalStatus;
  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) {
      nextErrors.name = `${l.nameLabel} is required.`;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (!message.trim()) {
      nextErrors.message = `${l.messageLabel} is required.`;
    }
    if (!consentAccepted) {
      nextErrors.consent = l.consentRequiredError;
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setInternalStatus({
        tone: "danger",
        title: l.validationErrorTitle,
        description: l.validationErrorDescription
      });
      return;
    }
    setSubmitting(true);
    setInternalStatus(null);
    try {
      await onSubmit?.({
        name: name.trim(),
        email: email.trim(),
        organization: organization.trim(),
        inquiryType,
        message: message.trim(),
        consentAccepted
      });
      setInternalStatus({
        tone: "success",
        title: l.successTitle,
        description: l.successDescription
      });
    } catch (err) {
      setInternalStatus({
        tone: "danger",
        title: l.validationErrorTitle,
        description: err instanceof Error ? err.message : l.validationErrorDescription
      });
    } finally {
      setSubmitting(false);
    }
  };
  return /* @__PURE__ */ jsxs(
    "section",
    {
      className: cn(
        "w-full rounded-2xl border border-rim bg-canvas-subtle/50 p-6 shadow-none sm:p-8",
        className
      ),
      children: [
        /* @__PURE__ */ jsxs("div", { className: "max-w-2xl", children: [
          kicker && /* @__PURE__ */ jsx("p", { className: "font-mono text-xs font-medium text-accent", children: kicker }),
          /* @__PURE__ */ jsx("h2", { className: "mt-1.5 break-keep font-serif text-2xl font-semibold text-ink [text-wrap:balance]", children: title }),
          description && /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm leading-relaxed text-ink-secondary", children: description })
        ] }),
        /* @__PURE__ */ jsxs("form", { onSubmit: handleSubmit, noValidate: true, className: "mt-6 space-y-5", children: [
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2", children: [
            /* @__PURE__ */ jsx(
              TextField,
              {
                label: l.nameLabel,
                name: "name",
                value: name,
                onChange: setName,
                placeholder: l.namePlaceholder,
                autoComplete: "name",
                required: true,
                error: fieldErrors.name
              }
            ),
            /* @__PURE__ */ jsx(
              TextField,
              {
                label: l.emailLabel,
                name: "email",
                type: "email",
                value: email,
                onChange: setEmail,
                placeholder: l.emailPlaceholder,
                autoComplete: "email",
                required: true,
                error: fieldErrors.email
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2", children: [
            /* @__PURE__ */ jsx(
              TextField,
              {
                label: l.organizationLabel,
                name: "organization",
                value: organization,
                onChange: setOrganization,
                placeholder: l.organizationPlaceholder,
                optionalLabel: l.optionalTag,
                autoComplete: "organization"
              }
            ),
            /* @__PURE__ */ jsx(
              SelectField,
              {
                label: l.inquiryTypeLabel,
                value: inquiryType,
                onChange: setInquiryType,
                options: inquiryTypes
              }
            )
          ] }),
          /* @__PURE__ */ jsx(
            TextareaField,
            {
              label: l.messageLabel,
              name: "message",
              value: message,
              onChange: setMessage,
              placeholder: l.messagePlaceholder,
              rows: 4,
              maxLength: 1200,
              required: true,
              error: fieldErrors.message
            }
          ),
          /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ jsxs(
              "label",
              {
                htmlFor: consentId,
                className: cn(
                  "flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border bg-surface px-4 py-3 transition-colors",
                  fieldErrors.consent ? "border-danger ring-1 ring-danger-rim" : "border-rim hover:border-accent/50"
                ),
                children: [
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      id: consentId,
                      type: "checkbox",
                      checked: consentAccepted,
                      required: true,
                      "aria-invalid": Boolean(fieldErrors.consent),
                      "aria-describedby": fieldErrors.consent ? `${consentId}-error` : `${consentId}-hint`,
                      onChange: (e) => setConsentAccepted(e.target.checked),
                      className: "mt-0.5 h-4 w-4 shrink-0 rounded border-rim accent-[var(--nb-accent)]"
                    }
                  ),
                  /* @__PURE__ */ jsxs("span", { className: "space-y-0.5", children: [
                    /* @__PURE__ */ jsx("span", { className: "block text-xs font-medium text-ink", children: l.consentLabel }),
                    /* @__PURE__ */ jsx(
                      "span",
                      {
                        id: `${consentId}-hint`,
                        className: "block text-xs text-ink-muted",
                        children: l.consentHint
                      }
                    )
                  ] })
                ]
              }
            ),
            fieldErrors.consent && /* @__PURE__ */ jsx(
              "p",
              {
                id: `${consentId}-error`,
                role: "alert",
                className: "text-xs font-medium text-danger",
                children: fieldErrors.consent
              }
            )
          ] }),
          activeStatus && /* @__PURE__ */ jsx(
            FeedbackBanner,
            {
              tone: activeStatus.tone,
              title: activeStatus.title,
              description: activeStatus.description
            }
          ),
          /* @__PURE__ */ jsx("div", { className: "flex flex-wrap items-center justify-end gap-3 pt-1", children: /* @__PURE__ */ jsx(
            ActionButton,
            {
              type: "submit",
              variant: "primary",
              size: "lg",
              shape: "pill",
              loading: submitting,
              leadingIcon: /* @__PURE__ */ jsx(Send, { "aria-hidden": "true", className: "h-3.5 w-3.5" }),
              children: submitting ? l.submittingLabel : l.submitLabel
            }
          ) })
        ] })
      ]
    }
  );
}

export { InquiryFormSection, KpiMetricStrip, ProcessStepFlow, ServicePackageGrid };
//# sourceMappingURL=chunk-JAUHB4DV.js.map
