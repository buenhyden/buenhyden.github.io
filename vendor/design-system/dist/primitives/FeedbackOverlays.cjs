"use client";
'use strict';

var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

var DEFAULT_STATUS_LABELS = {
  neutral: "NOTE",
  info: "INFO",
  success: "VERIFIED",
  warning: "CAUTION",
  danger: "ALERT"
};
function renderToneIcon(tone) {
  switch (tone) {
    case "success":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.CheckCircle2, { className: "h-4 w-4 text-accent shrink-0" });
    case "warning":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertTriangle, { className: "h-4 w-4 text-accent shrink-0" });
    case "danger":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ShieldAlert, { className: "h-4 w-4 text-accent shrink-0" });
    case "info":
    case "neutral":
    default:
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Info, { className: "h-4 w-4 text-accent shrink-0" });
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
      className: `flex w-full flex-col justify-between gap-4 rounded-2xl border border-rim bg-canvas-subtle/55 p-4 shadow-none sm:flex-row sm:items-center sm:px-5 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-w-0 items-start gap-3", children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-0.5", children: renderToneIcon(tone) }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0 space-y-1", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] font-semibold tracking-wider text-accent", children: statusLabel ?? DEFAULT_STATUS_LABELS[tone] }),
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
  const onCloseRef = react.useRef(onClose);
  const titleId = react.useId();
  react.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  react.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);
  react.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = "";
      onCloseRef.current();
    };
    dialog.addEventListener("close", handleClose);
    const needsLightDismissFallback = typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype);
    if (!needsLightDismissFallback) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }
    let pressedOutside = false;
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    };
    const handlePointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);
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

exports.EmptyStatePanel = EmptyStatePanel;
exports.FeedbackBanner = FeedbackBanner;
exports.FloatingToast = FloatingToast;
exports.ModalDialogShell = ModalDialogShell;
exports.SkeletonBlock = SkeletonBlock;
//# sourceMappingURL=FeedbackOverlays.cjs.map
//# sourceMappingURL=FeedbackOverlays.cjs.map