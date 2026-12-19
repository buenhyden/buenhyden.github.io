"use client";
'use strict';

var chunk6ZFHLFQ5_cjs = require('./chunk-6ZFHLFQ5.cjs');
var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

var DEFAULT_STATUS_LABELS = {
  neutral: "Note",
  info: "Info",
  success: "Verified",
  warning: "Caution",
  danger: "Alert"
};
var TONE_SURFACE_CLASSES = {
  neutral: "border-rim bg-canvas-subtle/55",
  info: "border-info-rim bg-info-soft",
  success: "border-success-rim bg-success-soft",
  warning: "border-warning-rim bg-warning-soft",
  danger: "border-danger-rim bg-danger-soft"
};
var TONE_TEXT_CLASSES = {
  neutral: "text-ink-secondary",
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger"
};
function renderToneIcon(tone) {
  const iconClass = `h-4 w-4 shrink-0 ${TONE_TEXT_CLASSES[tone]}`;
  switch (tone) {
    case "success":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.CheckCircle2, { "aria-hidden": "true", className: iconClass });
    case "warning":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertTriangle, { "aria-hidden": "true", className: iconClass });
    case "danger":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ShieldAlert, { "aria-hidden": "true", className: iconClass });
    case "info":
    case "neutral":
    default:
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Info, { "aria-hidden": "true", className: iconClass });
  }
}
function FeedbackBanner({
  tone = "info",
  statusLabel,
  title,
  description,
  action,
  onDismiss,
  dismissLabel = "Dismiss notice",
  className = ""
}) {
  const role = tone === "danger" || tone === "warning" ? "alert" : "status";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      role,
      "data-tone": tone,
      className: `flex w-full flex-col justify-between gap-4 rounded-2xl border p-4 shadow-none sm:flex-row sm:items-center sm:px-5 ${TONE_SURFACE_CLASSES[tone]} ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-w-0 items-start gap-3", children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-0.5", children: renderToneIcon(tone) }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0 space-y-1", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: `font-mono text-xs font-semibold ${TONE_TEXT_CLASSES[tone]}`, children: statusLabel ?? DEFAULT_STATUS_LABELS[tone] }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "font-mono text-xs text-ink-muted", children: "\xB7" }),
              /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-semibold text-ink sm:text-[13px]", children: title })
            ] }),
            description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs leading-relaxed text-ink-secondary", children: description })
          ] })
        ] }),
        (action || onDismiss) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
          action,
          onDismiss && /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: onDismiss,
              "aria-label": dismissLabel,
              className: "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rim bg-surface text-ink-muted transition-colors hover:text-ink",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-3.5 w-3.5" })
            }
          )
        ] })
      ]
    }
  );
}
function EmptyStatePanel({
  kicker,
  title,
  description,
  icon,
  resetLabel,
  onReset,
  secondaryAction,
  suggestionsSlot,
  className = ""
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `w-full rounded-2xl border border-rim bg-canvas-subtle/50 p-6 text-center shadow-none sm:p-10 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mx-auto flex max-w-lg flex-col items-center", children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-rim bg-surface text-accent", children: icon ?? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.SearchX, { className: "h-5 w-5" }) }),
          kicker && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-3 font-mono text-xs text-accent", children: kicker }),
          /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-2 break-keep font-serif text-lg font-semibold text-ink sm:text-xl [text-wrap:balance]", children: title }),
          description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm", children: description }),
          (onReset || secondaryAction) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-6 flex flex-wrap items-center justify-center gap-2.5", children: [
            onReset && resetLabel && /* @__PURE__ */ jsxRuntime.jsxs(
              "button",
              {
                type: "button",
                onClick: onReset,
                className: "inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.RotateCcw, { className: "h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: resetLabel })
                ]
              }
            ),
            secondaryAction
          ] })
        ] }),
        suggestionsSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-8 border-t border-rim pt-6 text-left", children: suggestionsSlot })
      ]
    }
  );
}
function FloatingToast({
  message,
  icon,
  actionLabel,
  onAction,
  onDismiss,
  position = "bottom-center",
  inlinePreview = false
}) {
  const toastRef = react.useRef(null);
  react.useEffect(() => {
    if (inlinePreview) return;
    const el = toastRef.current;
    if (!el || typeof el.showPopover !== "function") return;
    if (message) {
      try {
        if (!el.matches(":popover-open")) {
          el.showPopover();
        }
      } catch {
      }
    } else {
      try {
        if (el.matches(":popover-open")) {
          el.hidePopover();
        }
      } catch {
      }
    }
  }, [message, inlinePreview]);
  if (!message) return null;
  const positionClass = inlinePreview ? "relative inline-flex" : position === "bottom-right" ? "fixed inset-auto right-6 bottom-6 m-0 inline-flex" : "fixed inset-auto bottom-6 left-1/2 m-0 inline-flex -translate-x-1/2";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      ref: toastRef,
      popover: inlinePreview ? void 0 : "manual",
      role: "status",
      "aria-live": "polite",
      "data-ds-no-print": "true",
      className: `${positionClass} items-center gap-2.5 rounded-full border border-rim bg-surface/96 px-4 py-2 text-xs font-medium text-ink shadow-elevation backdrop-blur-xl whitespace-nowrap`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex text-accent shrink-0", children: icon ?? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Check, { className: "h-3.5 w-3.5" }) }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: message }),
        actionLabel && onAction && /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            onClick: onAction,
            className: "ml-1 font-mono text-xs font-semibold text-accent underline underline-offset-2 hover:opacity-80",
            children: actionLabel
          }
        ),
        onDismiss && /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            onClick: onDismiss,
            "aria-label": "Close notification",
            className: "ml-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-ink-muted hover:text-ink",
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-3 w-3" })
          }
        )
      ]
    }
  );
}
function SkeletonBlock({
  variant = "card",
  lines = 3,
  aspectRatio = "16 / 10",
  className = ""
}) {
  if (variant === "media") {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        "aria-hidden": "true",
        style: { aspectRatio },
        className: `w-full animate-pulse rounded-2xl border border-rim bg-canvas-subtle/75 motion-reduce:animate-none ${className}`
      }
    );
  }
  if (variant === "table-row") {
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        "aria-hidden": "true",
        className: `flex w-full animate-pulse items-center justify-between gap-4 border-b border-rim py-3.5 motion-reduce:animate-none ${className}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-3.5 w-1/4 rounded bg-canvas-subtle" }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-3.5 w-1/3 rounded bg-canvas-subtle" }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-3.5 w-16 rounded bg-canvas-subtle" })
        ]
      }
    );
  }
  if (variant === "prose") {
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        "aria-hidden": "true",
        className: `w-full animate-pulse space-y-3 motion-reduce:animate-none ${className}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-5 w-2/5 rounded-md bg-canvas-subtle" }),
          Array.from({ length: lines }, (_, idx) => /* @__PURE__ */ jsxRuntime.jsx(
            "div",
            {
              className: `h-3.5 rounded bg-canvas-subtle ${idx === lines - 1 ? "w-3/4" : "w-full"}`
            },
            idx
          ))
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      "aria-hidden": "true",
      className: `w-full animate-pulse rounded-2xl border border-rim bg-canvas-subtle/45 p-5 space-y-4 motion-reduce:animate-none ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            style: { aspectRatio },
            className: "w-full rounded-xl bg-canvas-subtle"
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-2.5", children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-3 w-24 rounded bg-canvas-subtle" }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-5 w-4/5 rounded bg-canvas-subtle" }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-3.5 w-full rounded bg-canvas-subtle" })
        ] })
      ]
    }
  );
}
function ModalDialogShell({
  open,
  onClose,
  title,
  kicker,
  description,
  closeLabel = "Close dialog",
  maxWidthClass = "max-w-xl",
  footerSlot,
  children
}) {
  const dialogRef = react.useRef(null);
  const titleId = react.useId();
  chunk6ZFHLFQ5_cjs.useNativeDialog(dialogRef, { open, onClose });
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "dialog",
    {
      ref: dialogRef,
      "data-ds-no-print": "true",
      "aria-labelledby": titleId,
      ...{ closedby: "any" },
      className: `ds-native-modal m-auto max-h-[84vh] w-[calc(100%-2rem)] ${maxWidthClass} flex-col overflow-hidden rounded-2xl border border-rim bg-surface/96 p-0 text-ink shadow-elevation backdrop-blur-2xl open:flex`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-start justify-between gap-4 border-b border-rim px-5 py-4 sm:px-6", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
            kicker && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs font-medium text-accent", children: kicker }),
            /* @__PURE__ */ jsxRuntime.jsx(
              "h2",
              {
                id: titleId,
                className: "mt-0.5 break-keep font-serif text-lg font-semibold text-ink sm:text-xl",
                children: title
              }
            ),
            description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs text-ink-secondary", children: description })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: () => dialogRef.current?.close(),
              "aria-label": closeLabel,
              className: "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rim bg-canvas-subtle/50 text-ink-muted transition-colors hover:text-ink shrink-0",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-4 w-4" })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 overflow-y-auto px-5 py-5 sm:px-6", children }),
        footerSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-wrap items-center justify-end gap-2.5 border-t border-rim bg-canvas/50 px-5 py-3.5 sm:px-6", children: footerSlot })
      ]
    }
  );
}
var BADGE_TONE_CLASSES = {
  neutral: "border-rim bg-canvas-subtle/70 text-ink-secondary",
  accent: "border-accent/40 bg-accent-soft text-accent",
  info: "border-info-rim bg-info-soft text-info",
  success: "border-success-rim bg-success-soft text-success",
  warning: "border-warning-rim bg-warning-soft text-warning",
  danger: "border-danger-rim bg-danger-soft text-danger"
};
var BADGE_DOT_CLASSES = {
  neutral: "bg-ink-muted",
  accent: "bg-accent",
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger"
};
function StatusBadge({
  children,
  tone = "neutral",
  size = "sm",
  showDot = false,
  icon,
  className = ""
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "span",
    {
      "data-tone": tone,
      className: `inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${size === "md" ? "px-3 py-1 text-xs" : "px-2.5 py-0.5 text-xs"} ${BADGE_TONE_CLASSES[tone]} ${className}`,
      children: [
        icon ? /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "inline-flex shrink-0", children: icon }) : showDot && /* @__PURE__ */ jsxRuntime.jsx(
          "span",
          {
            "aria-hidden": "true",
            className: `h-1.5 w-1.5 rounded-full shrink-0 ${BADGE_DOT_CLASSES[tone]}`
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children })
      ]
    }
  );
}
var PROGRESS_FILL_CLASSES = {
  accent: "bg-accent",
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger"
};
function ProgressBar({
  value,
  max = 100,
  label,
  ariaLabel,
  showValue = true,
  tone = "accent",
  size = "md",
  className = ""
}) {
  const labelId = react.useId();
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(safeMax, Math.max(0, value));
  const percent = Math.round(clamped / safeMax * 100);
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: `w-full space-y-1.5 ${className}`, children: [
    (label || showValue) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-baseline justify-between gap-2 text-xs", children: [
      label ? /* @__PURE__ */ jsxRuntime.jsx("span", { id: labelId, className: "font-medium text-ink", children: label }) : /* @__PURE__ */ jsxRuntime.jsx("span", {}),
      showValue && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "font-mono text-xs tabular-nums text-ink-secondary", children: [
        percent,
        "%"
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        role: "progressbar",
        "aria-valuenow": Math.round(clamped),
        "aria-valuemin": 0,
        "aria-valuemax": safeMax,
        "aria-labelledby": label ? labelId : void 0,
        "aria-label": !label ? ariaLabel || "Progress" : void 0,
        className: `w-full overflow-hidden rounded-full border border-rim bg-canvas-subtle ${size === "sm" ? "h-2" : "h-2.5"}`,
        children: /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            style: { width: `${percent}%` },
            className: `h-full rounded-full transition-[width] duration-200 ${PROGRESS_FILL_CLASSES[tone]}`
          }
        )
      }
    )
  ] });
}

exports.EmptyStatePanel = EmptyStatePanel;
exports.FeedbackBanner = FeedbackBanner;
exports.FloatingToast = FloatingToast;
exports.ModalDialogShell = ModalDialogShell;
exports.ProgressBar = ProgressBar;
exports.SkeletonBlock = SkeletonBlock;
exports.StatusBadge = StatusBadge;
//# sourceMappingURL=chunk-UTEJSYDZ.cjs.map
