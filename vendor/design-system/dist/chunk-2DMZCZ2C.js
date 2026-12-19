"use client";
import { useState, useRef, useId, useCallback, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { jsx, jsxs } from 'react/jsx-runtime';

function LocaleSwitcher({
  locales,
  activeLocale,
  onSelectLocale,
  ariaLabel = "Select language",
  variant = "dropdown",
  open: controlledOpen,
  onOpenChange,
  className = ""
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [popoverCoords, setPopoverCoords] = useState(null);
  const open = controlledOpen ?? uncontrolledOpen;
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const popoverId = useId();
  const setOpen = useCallback(
    (next) => {
      if (controlledOpen === void 0) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange]
  );
  const current = locales.find((item) => item.code === activeLocale) || locales[0];
  const syncPopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === "undefined") return;
    const rect = trigger.getBoundingClientRect();
    const panelHeight = popoverRef.current?.offsetHeight || 160;
    const belowTop = Math.round(rect.bottom + 8);
    const fitsBelow = belowTop + panelHeight <= window.innerHeight - 16;
    const resolvedTop = fitsBelow ? belowTop : Math.max(16, Math.round(rect.top - panelHeight - 8));
    setPopoverCoords({
      top: resolvedTop,
      right: Math.max(16, Math.round(window.innerWidth - rect.right))
    });
  }, []);
  useEffect(() => {
    if (variant !== "dropdown") return;
    const el = popoverRef.current;
    if (!el || typeof el.showPopover !== "function") return;
    if (open) {
      syncPopoverPosition();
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
  }, [open, variant, syncPopoverPosition]);
  useEffect(() => {
    if (variant !== "dropdown") return;
    const el = popoverRef.current;
    if (!el) return;
    const handleToggle = (event) => {
      const nextState = event.newState === "open";
      if (nextState) {
        syncPopoverPosition();
      }
      if (nextState !== open) {
        setOpen(nextState);
      }
    };
    el.addEventListener("toggle", handleToggle);
    return () => el.removeEventListener("toggle", handleToggle);
  }, [variant, open, setOpen, syncPopoverPosition]);
  useEffect(() => {
    if (!open || variant !== "dropdown") return;
    const handleViewportChange = () => syncPopoverPosition();
    window.addEventListener("resize", handleViewportChange, { passive: true });
    window.addEventListener("scroll", handleViewportChange, { passive: true });
    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange);
    };
  }, [open, variant, syncPopoverPosition]);
  if (!current) return null;
  if (variant === "segmented") {
    return /* @__PURE__ */ jsx(
      "div",
      {
        role: "group",
        "aria-label": ariaLabel,
        className: `grid grid-cols-2 gap-2 ${className}`,
        children: locales.map((loc) => {
          const active = loc.code === activeLocale;
          return /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              "aria-pressed": active,
              onClick: () => onSelectLocale(loc.code),
              className: `flex min-h-10 items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${active ? "border-ink bg-ink text-canvas" : "border-rim bg-surface text-ink-secondary hover:text-ink"}`,
              children: [
                /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
                  /* @__PURE__ */ jsx("span", { className: "font-mono", children: loc.short }),
                  /* @__PURE__ */ jsx("span", { children: loc.label })
                ] }),
                typeof loc.count === "number" && /* @__PURE__ */ jsx("span", { className: "font-mono text-xs tabular-nums opacity-80", children: loc.count })
              ]
            },
            loc.code
          );
        })
      }
    );
  }
  return /* @__PURE__ */ jsxs("div", { className: `relative ${className}`, children: [
    /* @__PURE__ */ jsxs(
      "button",
      {
        ref: triggerRef,
        type: "button",
        popoverTarget: popoverId,
        onClick: (e) => {
          if (typeof popoverRef.current?.showPopover !== "function") {
            e.preventDefault();
            setOpen(!open);
          }
        },
        "aria-expanded": open,
        "aria-controls": popoverId,
        "aria-label": ariaLabel,
        className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-rim bg-canvas/75 px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-elevated whitespace-nowrap shrink-0",
        children: [
          /* @__PURE__ */ jsx(Globe, { className: "h-3.5 w-3.5 text-accent shrink-0" }),
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: current.short }),
          /* @__PURE__ */ jsx(
            ChevronDown,
            {
              className: `h-3 w-3 text-ink-muted transition-transform duration-200 ${open ? "rotate-180 text-accent" : ""}`
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsx(
      "div",
      {
        ref: popoverRef,
        id: popoverId,
        popover: "auto",
        style: popoverCoords ? {
          top: `${popoverCoords.top}px`,
          right: `${popoverCoords.right}px`,
          left: "auto",
          bottom: "auto"
        } : void 0,
        className: "ds-native-popover fixed m-0 w-44 max-w-[calc(100vw-2rem)] rounded-2xl border border-rim bg-surface/96 p-1.5 text-ink shadow-elevation backdrop-blur-2xl",
        children: /* @__PURE__ */ jsx("ul", { "aria-label": ariaLabel, className: "space-y-0.5", children: locales.map((loc) => {
          const isSelected = loc.code === activeLocale;
          return /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              "aria-current": isSelected ? "true" : void 0,
              onClick: () => {
                onSelectLocale(loc.code);
                setOpen(false);
                try {
                  popoverRef.current?.hidePopover?.();
                } catch {
                }
              },
              className: `flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors whitespace-nowrap ${isSelected ? "bg-accent-soft font-semibold text-ink" : "text-ink-secondary hover:bg-surface-elevated hover:text-ink"}`,
              children: [
                /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-2", children: [
                  /* @__PURE__ */ jsx("span", { className: "font-mono text-xs text-accent", children: loc.short }),
                  /* @__PURE__ */ jsx("span", { children: loc.label })
                ] }),
                /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-ink-muted", children: [
                  typeof loc.count === "number" && /* @__PURE__ */ jsx("span", { children: loc.count }),
                  isSelected && /* @__PURE__ */ jsx(Check, { className: "h-3.5 w-3.5 text-accent" })
                ] })
              ]
            }
          ) }, loc.code);
        }) })
      }
    )
  ] });
}

export { LocaleSwitcher };
//# sourceMappingURL=chunk-2DMZCZ2C.js.map
