"use client";
import { cn } from './chunk-SRIJKALI.js';
import { AppLink_default } from './chunk-JYEZDMYF.js';
import { useId, useState, useRef, useCallback, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { jsxs, jsx, Fragment } from 'react/jsx-runtime';

function TabsPanelGroup({
  items,
  value,
  defaultValue,
  onChange,
  ariaLabel,
  variant = "underline",
  className
}) {
  const baseId = useId();
  const enabledItems = items.filter((item) => !item.disabled);
  const firstEnabledId = enabledItems[0]?.id ?? items[0]?.id ?? "";
  const [internalId, setInternalId] = useState(
    defaultValue ?? firstEnabledId
  );
  const activeId = value ?? internalId;
  const tabRefs = useRef({});
  const panelContainerRef = useRef(null);
  const selectTab = useCallback(
    (nextId) => {
      if (value === void 0) {
        setInternalId(nextId);
      }
      onChange?.(nextId);
    },
    [onChange, value]
  );
  useEffect(() => {
    const activeTab = tabRefs.current[activeId];
    if (!activeTab) return;
    const reducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeTab.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: reducedMotion ? "auto" : "smooth"
    });
  }, [activeId]);
  useEffect(() => {
    const container = panelContainerRef.current;
    if (!container) return;
    const handleBeforeMatch = (event) => {
      const target = event.target;
      const matchedId = target?.closest("[data-ds-tabpanel-id]")?.dataset.dsTabpanelId;
      if (matchedId) {
        selectTab(matchedId);
      }
    };
    container.addEventListener("beforematch", handleBeforeMatch);
    return () => container.removeEventListener("beforematch", handleBeforeMatch);
  }, [selectTab]);
  if (items.length === 0) return null;
  const handleKeyDown = (e) => {
    if (enabledItems.length <= 1) return;
    const currentIdx = enabledItems.findIndex((item) => item.id === activeId);
    let nextIdx = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (currentIdx + 1 + enabledItems.length) % enabledItems.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (currentIdx - 1 + enabledItems.length) % enabledItems.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = enabledItems.length - 1;
    }
    if (nextIdx >= 0) {
      e.preventDefault();
      const target = enabledItems[nextIdx];
      selectTab(target.id);
      tabRefs.current[target.id]?.focus();
    }
  };
  return /* @__PURE__ */ jsxs("div", { ref: panelContainerRef, className: cn("w-full min-w-0 space-y-4", className), children: [
    /* @__PURE__ */ jsx(
      "div",
      {
        role: "tablist",
        "aria-label": ariaLabel,
        onKeyDown: handleKeyDown,
        className: cn(
          "nb-no-scrollbar nb-scroll-fade-right flex max-w-full min-w-0 items-center gap-1 overflow-x-auto",
          variant === "segmented" ? "rounded-xl border border-rim bg-surface p-1" : "border-b border-rim pb-0"
        ),
        children: items.map((item) => {
          const isSelected = item.id === activeId;
          const tabId = `${baseId}-tab-${item.id}`;
          const panelId = `${baseId}-panel-${item.id}`;
          return /* @__PURE__ */ jsxs(
            "button",
            {
              ref: (el) => {
                tabRefs.current[item.id] = el;
              },
              id: tabId,
              type: "button",
              role: "tab",
              disabled: item.disabled,
              "aria-selected": isSelected,
              "aria-controls": panelId,
              tabIndex: isSelected ? 0 : -1,
              onClick: () => selectTab(item.id),
              className: cn(
                "inline-flex min-h-11 items-center gap-2 px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:pointer-events-none disabled:opacity-40 sm:min-h-10",
                variant === "segmented" ? isSelected ? "rounded-lg bg-ink text-canvas" : "rounded-lg text-ink-secondary hover:bg-surface-elevated hover:text-ink" : isSelected ? "border-b-2 border-accent text-accent -mb-px" : "border-b-2 border-transparent text-ink-secondary hover:text-ink -mb-px"
              ),
              children: [
                item.icon && /* @__PURE__ */ jsx("span", { className: "inline-flex shrink-0", children: item.icon }),
                /* @__PURE__ */ jsx("span", { children: item.label }),
                item.badge !== void 0 && /* @__PURE__ */ jsx(
                  "span",
                  {
                    className: cn(
                      "font-mono text-xs tabular-nums",
                      variant === "segmented" && isSelected ? "opacity-85" : "text-ink-muted"
                    ),
                    children: item.badge
                  }
                )
              ]
            },
            item.id
          );
        })
      }
    ),
    items.map((item) => {
      const isSelected = item.id === activeId;
      return /* @__PURE__ */ jsx(
        "div",
        {
          id: `${baseId}-panel-${item.id}`,
          "data-ds-tabpanel-id": item.id,
          role: "tabpanel",
          "aria-labelledby": `${baseId}-tab-${item.id}`,
          hidden: isSelected ? void 0 : "until-found",
          tabIndex: isSelected ? 0 : -1,
          className: "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/55 rounded-2xl",
          children: /* @__PURE__ */ jsx("div", { className: "rounded-2xl border border-rim bg-canvas-subtle/45 p-5 sm:p-6", children: item.content })
        },
        item.id
      );
    })
  ] });
}
function computeClampedPopoverPosition(triggerRect, popoverWidth, popoverHeight, preferredPlacement, align) {
  const gap = 8;
  const edgePad = 12;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = triggerRect.left;
  if (align === "center") {
    left = triggerRect.left + triggerRect.width / 2 - popoverWidth / 2;
  } else if (align === "end") {
    left = triggerRect.right - popoverWidth;
  }
  left = Math.max(edgePad, Math.min(left, vw - popoverWidth - edgePad));
  const spaceBelow = vh - triggerRect.bottom - edgePad;
  const spaceAbove = triggerRect.top - edgePad;
  const placeTop = preferredPlacement === "top" ? spaceAbove >= popoverHeight + gap || spaceAbove >= spaceBelow : spaceBelow < popoverHeight + gap && spaceAbove > spaceBelow;
  const rawTop = placeTop ? triggerRect.top - popoverHeight - gap : triggerRect.bottom + gap;
  const top = Math.max(edgePad, Math.min(rawTop, vh - popoverHeight - edgePad));
  return { top, left };
}
function PopoverTooltip({
  content,
  children,
  placement = "top",
  triggerAriaLabel,
  className
}) {
  const tipId = useId();
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const hideTimerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const clearPendingHide = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);
  const syncTipPosition = useCallback(() => {
    const trigger = triggerRef.current;
    const pop = popoverRef.current;
    if (!trigger || !pop) return;
    const triggerRect = trigger.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const width = popRect.width > 0 ? popRect.width : 220;
    const height = popRect.height > 0 ? popRect.height : 44;
    const pos = computeClampedPopoverPosition(
      triggerRect,
      width,
      height,
      placement,
      "center"
    );
    pop.style.top = `${pos.top}px`;
    pop.style.left = `${pos.left}px`;
  }, [placement]);
  const showTip = useCallback(() => {
    clearPendingHide();
    const pop = popoverRef.current;
    if (!pop) return;
    try {
      if (typeof pop.showPopover === "function" && !pop.matches(":popover-open")) {
        pop.showPopover();
      }
    } catch {
    }
    syncTipPosition();
    setIsOpen(true);
  }, [clearPendingHide, syncTipPosition]);
  const hideTip = useCallback(() => {
    clearPendingHide();
    const pop = popoverRef.current;
    if (!pop) return;
    try {
      if (typeof pop.hidePopover === "function" && pop.matches(":popover-open")) {
        pop.hidePopover();
      }
    } catch {
    }
    setIsOpen(false);
  }, [clearPendingHide]);
  const scheduleHideTip = useCallback(() => {
    clearPendingHide();
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      hideTip();
    }, 120);
  }, [clearPendingHide, hideTip]);
  useEffect(() => {
    const pop = popoverRef.current;
    if (!pop) return;
    const handleToggle = (e) => {
      const open = e.newState === "open";
      setIsOpen(open);
      if (open) syncTipPosition();
    };
    pop.addEventListener("toggle", handleToggle);
    return () => {
      pop.removeEventListener("toggle", handleToggle);
      clearPendingHide();
    };
  }, [clearPendingHide, syncTipPosition]);
  useEffect(() => {
    if (!isOpen) return;
    const onViewportChange = () => syncTipPosition();
    window.addEventListener("resize", onViewportChange, { passive: true });
    window.addEventListener("scroll", onViewportChange, {
      passive: true,
      capture: true
    });
    return () => {
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [isOpen, syncTipPosition]);
  return /* @__PURE__ */ jsxs("span", { className: cn("relative inline-flex items-center", className), children: [
    /* @__PURE__ */ jsx(
      "button",
      {
        ref: triggerRef,
        type: "button",
        "aria-describedby": tipId,
        "aria-label": triggerAriaLabel,
        onPointerEnter: showTip,
        onMouseEnter: showTip,
        onPointerLeave: scheduleHideTip,
        onMouseLeave: scheduleHideTip,
        onFocus: showTip,
        onBlur: scheduleHideTip,
        onKeyDown: (e) => {
          if (e.key === "Escape") {
            hideTip();
          }
        },
        onClick: () => {
          const pop = popoverRef.current;
          if (pop && pop.matches(":popover-open")) {
            hideTip();
          } else {
            showTip();
          }
        },
        className: "inline-flex min-h-11 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 sm:min-h-9",
        children
      }
    ),
    /* @__PURE__ */ jsx(
      "div",
      {
        ref: popoverRef,
        id: tipId,
        role: "tooltip",
        popover: "auto",
        onPointerEnter: clearPendingHide,
        onMouseEnter: clearPendingHide,
        onPointerLeave: scheduleHideTip,
        onMouseLeave: scheduleHideTip,
        className: "ds-native-popover fixed inset-auto m-0 max-w-xs rounded-xl border border-rim bg-surface/96 px-3 py-2 text-xs leading-relaxed text-ink shadow-elevation backdrop-blur-xl",
        children: content
      }
    )
  ] });
}
function ActionDropdownMenu({
  label,
  items,
  align = "end",
  leadingIcon,
  ariaLabel,
  className
}) {
  const menuId = useId();
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState(
    null
  );
  const positionPopover = useCallback(() => {
    const trigger = triggerRef.current;
    const pop = popoverRef.current;
    if (!trigger || !pop) return;
    const triggerRect = trigger.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const width = popRect.width > 0 ? popRect.width : 240;
    const height = popRect.height > 0 ? popRect.height : 180;
    setCoords(
      computeClampedPopoverPosition(triggerRect, width, height, "bottom", align)
    );
  }, [align]);
  useEffect(() => {
    const pop = popoverRef.current;
    if (!pop) return;
    const handleToggle = (e) => {
      const nextOpen = e.newState === "open";
      setIsOpen(nextOpen);
      if (nextOpen) {
        positionPopover();
        window.requestAnimationFrame(() => {
          const firstItem = pop.querySelector(
            '[role="menuitem"]:not([aria-disabled="true"]):not(:disabled)'
          );
          firstItem?.focus();
        });
      }
    };
    pop.addEventListener("toggle", handleToggle);
    return () => pop.removeEventListener("toggle", handleToggle);
  }, [positionPopover]);
  useEffect(() => {
    if (!isOpen) return;
    const onViewportChange = () => positionPopover();
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [isOpen, positionPopover]);
  const closeMenu = useCallback((returnFocus = false) => {
    const pop = popoverRef.current;
    if (pop) {
      try {
        if (typeof pop.hidePopover === "function" && pop.matches(":popover-open")) {
          pop.hidePopover();
        }
      } catch {
      }
    }
    setIsOpen(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);
  const toggleMenu = () => {
    const pop = popoverRef.current;
    if (!pop) return;
    try {
      if (typeof pop.togglePopover === "function") {
        pop.togglePopover();
      }
    } catch {
      setIsOpen((prev) => !prev);
    }
  };
  const handleMenuKeyDown = (e) => {
    const pop = popoverRef.current;
    if (!pop) return;
    const focusables = Array.from(
      pop.querySelectorAll(
        '[role="menuitem"]:not([aria-disabled="true"]):not(:disabled)'
      )
    );
    if (focusables.length === 0) return;
    const currentIdx = focusables.indexOf(
      document.activeElement
    );
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusables[(currentIdx + 1) % focusables.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusables[(currentIdx - 1 + focusables.length) % focusables.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      focusables[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      focusables[focusables.length - 1]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeMenu(true);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: cn("relative inline-flex", className), children: [
    /* @__PURE__ */ jsxs(
      "button",
      {
        ref: triggerRef,
        type: "button",
        "aria-haspopup": "menu",
        "aria-expanded": isOpen,
        "aria-controls": menuId,
        "aria-label": ariaLabel,
        onClick: toggleMenu,
        className: "inline-flex min-h-11 items-center gap-2 rounded-xl border border-rim bg-surface px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-accent/55 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 whitespace-nowrap sm:min-h-10",
        children: [
          leadingIcon && /* @__PURE__ */ jsx("span", { className: "inline-flex shrink-0 text-accent", children: leadingIcon }),
          /* @__PURE__ */ jsx("span", { children: label }),
          /* @__PURE__ */ jsx(
            ChevronDown,
            {
              "aria-hidden": "true",
              className: cn(
                "h-3.5 w-3.5 text-ink-muted transition-transform duration-200 shrink-0",
                isOpen && "rotate-180"
              )
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsx(
      "div",
      {
        ref: popoverRef,
        id: menuId,
        role: "menu",
        popover: "auto",
        onKeyDown: handleMenuKeyDown,
        style: coords ? { top: `${coords.top}px`, left: `${coords.left}px` } : void 0,
        className: "ds-native-popover fixed inset-auto m-0 min-w-[220px] max-w-[min(300px,calc(100vw-24px))] rounded-2xl border border-rim bg-surface/96 p-1.5 text-ink shadow-elevation backdrop-blur-xl",
        children: items.map((item) => {
          const itemClasses = cn(
            "flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
            item.disabled ? "pointer-events-none opacity-45" : item.tone === "danger" ? "text-danger hover:bg-danger-soft" : "text-ink hover:bg-surface-elevated"
          );
          const body = /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-center gap-2.5", children: [
              item.icon && /* @__PURE__ */ jsx(
                "span",
                {
                  "aria-hidden": "true",
                  className: cn(
                    "inline-flex shrink-0",
                    item.tone === "danger" ? "text-danger" : "text-accent"
                  ),
                  children: item.icon
                }
              ),
              /* @__PURE__ */ jsxs("span", { className: "min-w-0", children: [
                /* @__PURE__ */ jsx("span", { className: "block truncate font-medium", children: item.label }),
                item.description && /* @__PURE__ */ jsx("span", { className: "block truncate text-xs text-ink-muted", children: item.description })
              ] })
            ] }),
            item.shortcut && /* @__PURE__ */ jsx("kbd", { className: "rounded border border-rim bg-canvas-subtle px-1.5 py-0.5 font-mono text-xs text-ink-muted shrink-0", children: item.shortcut })
          ] });
          if (item.href && !item.disabled) {
            return /* @__PURE__ */ jsx(
              AppLink_default,
              {
                role: "menuitem",
                href: item.href,
                onClick: () => {
                  item.onSelect?.();
                  closeMenu(false);
                },
                className: itemClasses,
                children: body
              },
              item.id
            );
          }
          return /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              role: "menuitem",
              disabled: item.disabled,
              "aria-disabled": item.disabled || void 0,
              onClick: () => {
                item.onSelect?.();
                closeMenu(true);
              },
              className: itemClasses,
              children: body
            },
            item.id
          );
        })
      }
    )
  ] });
}

export { ActionDropdownMenu, PopoverTooltip, TabsPanelGroup };
//# sourceMappingURL=chunk-RHARB6HU.js.map
