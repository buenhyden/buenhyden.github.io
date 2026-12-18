"use client";
'use strict';

var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');
var NextLink = require('next/link');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var NextLink__default = /*#__PURE__*/_interopDefault(NextLink);

var WARM_OPPOSITE_THEME_EVENT = "nb-warm-opposite-theme";
function warmOppositeThemeLayers() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(WARM_OPPOSITE_THEME_EVENT));
}
function resolveHrefString(href) {
  if (typeof href === "string") return href;
  if (href && typeof href === "object" && typeof href.pathname === "string") {
    return href.pathname;
  }
  return null;
}
function AppLink({
  prefetch = false,
  onPointerEnter,
  onHoverHref,
  href,
  ...props
}) {
  const handlePointerEnter = react.useCallback(
    (e) => {
      if (onHoverHref) {
        const targetHref = resolveHrefString(href);
        if (targetHref) {
          onHoverHref(targetHref);
        }
      }
      onPointerEnter?.(e);
    },
    [href, onHoverHref, onPointerEnter]
  );
  return /* @__PURE__ */ jsxRuntime.jsx(
    NextLink__default.default,
    {
      prefetch,
      href,
      onPointerEnter: handlePointerEnter,
      ...props
    }
  );
}
var AppLink_default = AppLink;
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
  const [uncontrolledOpen, setUncontrolledOpen] = react.useState(false);
  const [popoverCoords, setPopoverCoords] = react.useState(null);
  const open = controlledOpen ?? uncontrolledOpen;
  const triggerRef = react.useRef(null);
  const popoverRef = react.useRef(null);
  const popoverId = react.useId();
  const setOpen = react.useCallback(
    (next) => {
      if (controlledOpen === void 0) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange]
  );
  const current = locales.find((item) => item.code === activeLocale) || locales[0];
  const syncPopoverPosition = react.useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === "undefined") return;
    const rect = trigger.getBoundingClientRect();
    setPopoverCoords({
      top: Math.round(rect.bottom + 8),
      right: Math.max(16, Math.round(window.innerWidth - rect.right))
    });
  }, []);
  react.useEffect(() => {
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
  react.useEffect(() => {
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
  react.useEffect(() => {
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
    return /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        role: "group",
        "aria-label": ariaLabel,
        className: `grid grid-cols-2 gap-2 ${className}`,
        children: locales.map((loc) => {
          const active = loc.code === activeLocale;
          return /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              "aria-pressed": active,
              onClick: () => onSelectLocale(loc.code),
              className: `flex min-h-10 items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${active ? "border-ink bg-ink text-canvas" : "border-rim bg-surface text-ink-secondary hover:text-ink"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono", children: loc.short }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: loc.label })
                ] }),
                typeof loc.count === "number" && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] tabular-nums opacity-80", children: loc.count })
              ]
            },
            loc.code
          );
        })
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: `relative ${className}`, children: [
    /* @__PURE__ */ jsxRuntime.jsxs(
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
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Globe, { className: "h-3.5 w-3.5 text-accent shrink-0" }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono", children: current.short }),
          /* @__PURE__ */ jsxRuntime.jsx(
            lucideReact.ChevronDown,
            {
              className: `h-3 w-3 text-ink-muted transition-transform duration-200 ${open ? "rotate-180 text-accent" : ""}`
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(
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
        children: /* @__PURE__ */ jsxRuntime.jsx("ul", { "aria-label": ariaLabel, className: "space-y-0.5", children: locales.map((loc) => {
          const isSelected = loc.code === activeLocale;
          return /* @__PURE__ */ jsxRuntime.jsx("li", { children: /* @__PURE__ */ jsxRuntime.jsxs(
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
                /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] text-accent", children: loc.short }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: loc.label })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1.5 font-mono text-[10.5px] tabular-nums text-ink-muted", children: [
                  typeof loc.count === "number" && /* @__PURE__ */ jsxRuntime.jsx("span", { children: loc.count }),
                  isSelected && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Check, { className: "h-3.5 w-3.5 text-accent" })
                ] })
              ]
            }
          ) }, loc.code);
        }) })
      }
    )
  ] });
}
function UmbrellaFloatingNav({
  brandName,
  brandHref = "/",
  isBrandActive = false,
  umbrellaGroups = [],
  directLinks = [],
  onOpenSearch,
  searchLabel = "Search",
  searchShortcutHint = "\u2318K",
  locales,
  activeLocale,
  onSelectLocale,
  localeSectionLabel = "Language",
  theme,
  onToggleTheme,
  themeToggleLabel = "Toggle theme",
  primaryAction,
  readingProgress = null,
  openMenuLabel = "Open menu",
  closeMenuLabel = "Close menu",
  containedPreview = false,
  hideAtTop = false,
  onNavigateHref,
  onHoverHref
}) {
  const [openGroupId, setOpenGroupId] = react.useState(null);
  const [mobileOpen, setMobileOpen] = react.useState(false);
  const [isAtTop, setIsAtTop] = react.useState(hideAtTop && !containedPreview);
  const [dropdownCoords, setDropdownCoords] = react.useState({});
  const navIdPrefix = react.useId();
  const navRef = react.useRef(null);
  const mobileDialogRef = react.useRef(null);
  const triggerRefs = react.useRef({});
  const popoverRefs = react.useRef({});
  const hideAllPopovers = react.useCallback(() => {
    for (const el of Object.values(popoverRefs.current)) {
      try {
        if (el && el.matches(":popover-open")) {
          el.hidePopover();
        }
      } catch {
      }
    }
  }, []);
  const closeAll = react.useCallback(() => {
    setOpenGroupId(null);
    setMobileOpen(false);
    hideAllPopovers();
    const dialog = mobileDialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
  }, [hideAllPopovers]);
  const syncDropdownPosition = react.useCallback((groupId) => {
    const trigger = triggerRefs.current[groupId];
    if (!trigger || typeof window === "undefined") return;
    const rect = trigger.getBoundingClientRect();
    const panelWidth = Math.min(304, window.innerWidth - 32);
    const centeredLeft = rect.left + rect.width / 2 - panelWidth / 2;
    const clampedLeft = Math.max(
      16,
      Math.min(centeredLeft, window.innerWidth - panelWidth - 16)
    );
    setDropdownCoords((prev) => ({
      ...prev,
      [groupId]: {
        top: Math.round(rect.bottom + 10),
        left: Math.round(clampedLeft)
      }
    }));
  }, []);
  react.useEffect(() => {
    if (!hideAtTop || containedPreview || typeof window === "undefined") {
      setIsAtTop(false);
      return;
    }
    const updateTopState = () => {
      setIsAtTop(window.scrollY <= 48);
    };
    updateTopState();
    window.addEventListener("scroll", updateTopState, { passive: true });
    return () => window.removeEventListener("scroll", updateTopState);
  }, [hideAtTop, containedPreview]);
  react.useEffect(() => {
    if (containedPreview) return;
    const dialog = mobileDialogRef.current;
    if (!dialog) return;
    if (mobileOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [mobileOpen, containedPreview]);
  react.useEffect(() => {
    if (containedPreview) return;
    const dialog = mobileDialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = "";
      setMobileOpen(false);
    };
    dialog.addEventListener("close", handleClose);
    const needsLightDismissFallback = typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype);
    if (!needsLightDismissFallback) {
      return () => dialog.removeEventListener("close", handleClose);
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
  }, [containedPreview]);
  react.useEffect(() => {
    if (!openGroupId || openGroupId === "__locale__" || containedPreview) return;
    syncDropdownPosition(openGroupId);
    const onViewportChange = () => syncDropdownPosition(openGroupId);
    window.addEventListener("resize", onViewportChange, { passive: true });
    window.addEventListener("scroll", onViewportChange, { passive: true });
    return () => {
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange);
    };
  }, [openGroupId, containedPreview, syncDropdownPosition]);
  react.useEffect(() => {
    if (!containedPreview) return;
    const onPointerDown = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenGroupId(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpenGroupId(null);
        setMobileOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [containedPreview]);
  const handleItemNavigate = (e, href) => {
    closeAll();
    if (onNavigateHref) {
      e.preventDefault();
      onNavigateHref(href);
    }
  };
  const isDark = theme === "dark";
  const isCapsuleHidden = hideAtTop && !containedPreview && isAtTop && !mobileOpen && !openGroupId;
  const clampedProgress = typeof readingProgress === "number" ? Math.min(1, Math.max(0, readingProgress)) : null;
  const renderMobileSheetContent = () => /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-3", children: [
    umbrellaGroups.map((group) => /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: "rounded-xl border border-rim bg-canvas-subtle/50 p-3",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-serif text-sm font-semibold text-ink", children: group.label }),
          group.featuredItem && /* @__PURE__ */ jsxRuntime.jsxs(
            AppLink_default,
            {
              href: group.featuredItem.href,
              "aria-current": group.featuredItem.active ? "page" : void 0,
              onClick: (e) => handleItemNavigate(e, group.featuredItem.href),
              className: `mt-2 flex min-h-10 items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${group.featuredItem.active ? "border-accent/55 bg-accent-soft/65 font-semibold text-ink" : "border-rim bg-surface text-ink"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: group.featuredItem.label }),
                group.featuredItem.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "ml-1.5 font-mono text-[11px] tabular-nums text-accent shrink-0", children: group.featuredItem.count })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2", children: group.items.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
            AppLink_default,
            {
              href: item.href,
              "data-category": item.categoryTone,
              "aria-current": item.active ? "page" : void 0,
              onClick: (e) => handleItemNavigate(e, item.href),
              className: `flex min-h-10 items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors ${item.active ? "border-category/50 bg-category-soft font-semibold text-category" : "border-rim bg-surface font-medium text-ink"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: item.label }),
                item.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: `ml-1.5 font-mono text-[11px] tabular-nums shrink-0 ${item.active ? "text-category" : "text-ink-muted"}`,
                    children: item.count
                  }
                )
              ]
            },
            item.id
          )) })
        ]
      },
      group.id
    )),
    directLinks.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "rounded-xl border border-rim bg-canvas-subtle/50 p-3", children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: "grid grid-cols-1 gap-1.5 sm:grid-cols-2", children: directLinks.map((link) => /* @__PURE__ */ jsxRuntime.jsx(
      AppLink_default,
      {
        href: link.href,
        "aria-current": link.active ? "page" : void 0,
        onClick: (e) => handleItemNavigate(e, link.href),
        className: `flex min-h-10 items-center rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${link.active ? "border-accent/55 bg-accent-soft/65 font-semibold text-ink" : "border-rim bg-surface text-ink"}`,
        children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: link.label })
      },
      link.id
    )) }) }),
    locales && activeLocale && onSelectLocale && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "rounded-xl border border-rim bg-canvas-subtle/50 p-3 space-y-2", children: [
      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-semibold text-ink", children: localeSectionLabel }),
      /* @__PURE__ */ jsxRuntime.jsx(
        LocaleSwitcher,
        {
          variant: "segmented",
          locales,
          activeLocale,
          onSelectLocale: (code) => {
            onSelectLocale(code);
            closeAll();
          }
        }
      )
    ] })
  ] });
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "header",
    {
      ref: navRef,
      "data-ds-floating-nav": "true",
      ...isCapsuleHidden ? { inert: "" } : {},
      style: clampedProgress !== null ? {
        "--nav-progress": clampedProgress.toFixed(4)
      } : void 0,
      className: containedPreview ? "relative z-30 w-full" : `pointer-events-none fixed inset-x-0 top-3.5 z-50 transition-all duration-300 motion-reduce:transition-none sm:top-4 ${isCapsuleHidden ? "opacity-0 -translate-y-2" : "opacity-100 translate-y-0"}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: containedPreview ? "w-full" : "mx-auto w-full max-w-6xl px-4 sm:px-6",
            children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "pointer-events-auto relative flex h-14 items-center justify-between gap-4 rounded-full border border-rim bg-surface/88 px-4 shadow-elevation backdrop-blur-xl sm:gap-8 sm:px-6", children: [
              /* @__PURE__ */ jsxRuntime.jsxs(
                AppLink_default,
                {
                  href: brandHref,
                  onHoverHref,
                  onClick: (e) => handleItemNavigate(e, brandHref),
                  "aria-current": isBrandActive ? "page" : void 0,
                  className: "relative py-1 font-serif text-lg font-semibold tracking-tight text-ink transition-opacity hover:opacity-80 whitespace-nowrap shrink-0",
                  children: [
                    /* @__PURE__ */ jsxRuntime.jsx("span", { children: brandName }),
                    isBrandActive && /* @__PURE__ */ jsxRuntime.jsx(
                      "span",
                      {
                        "aria-hidden": "true",
                        className: "pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full bg-accent/75"
                      }
                    )
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsxs(
                "nav",
                {
                  "aria-label": "Primary Navigation",
                  className: "hidden md:flex items-center gap-2",
                  children: [
                    umbrellaGroups.map((group) => {
                      const isOpen = openGroupId === group.id;
                      const panelId = `${navIdPrefix}-group-${group.id}`;
                      const coords = dropdownCoords[group.id];
                      const renderGroupPanelBody = () => /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                        group.featuredItem && /* @__PURE__ */ jsxRuntime.jsxs(
                          AppLink_default,
                          {
                            href: group.featuredItem.href,
                            onHoverHref,
                            onClick: (e) => handleItemNavigate(e, group.featuredItem.href),
                            className: `mb-2.5 flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition-colors ${group.featuredItem.active ? "border-accent/50 bg-accent-soft/60" : "border-rim bg-canvas-subtle/50 hover:bg-surface-elevated"}`,
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "truncate text-xs font-semibold text-ink", children: group.featuredItem.label }),
                                group.featuredItem.subtitle && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "truncate text-[11px] text-ink-muted", children: group.featuredItem.subtitle })
                              ] }),
                              group.featuredItem.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "ml-2 font-mono text-xs tabular-nums text-accent shrink-0", children: group.featuredItem.count })
                            ]
                          }
                        ),
                        group.sectionHeading && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "px-2 pb-1.5 font-mono text-[10.5px] tracking-wide text-ink-muted", children: group.sectionHeading }),
                        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "space-y-0.5", children: group.items.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
                          AppLink_default,
                          {
                            href: item.href,
                            onHoverHref,
                            "data-category": item.categoryTone,
                            "aria-current": item.active ? "page" : void 0,
                            onClick: (e) => handleItemNavigate(e, item.href),
                            className: `flex min-h-9 items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors ${item.active ? "border-category/45 bg-category-soft font-semibold text-ink" : "border-transparent text-ink-secondary hover:bg-surface-elevated hover:text-ink"}`,
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                                /* @__PURE__ */ jsxRuntime.jsx(
                                  "p",
                                  {
                                    className: `truncate ${item.active ? "font-semibold text-category" : "font-medium text-ink"}`,
                                    children: item.label
                                  }
                                ),
                                item.subtitle && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "truncate text-[11px] text-ink-muted", children: item.subtitle })
                              ] }),
                              item.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx(
                                "span",
                                {
                                  className: `ml-2 font-mono tabular-nums shrink-0 ${item.active ? "font-semibold text-category" : "text-ink-muted"}`,
                                  children: item.count
                                }
                              )
                            ]
                          },
                          item.id
                        )) })
                      ] });
                      return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative", children: [
                        /* @__PURE__ */ jsxRuntime.jsxs(
                          "button",
                          {
                            ref: (node) => {
                              triggerRefs.current[group.id] = node;
                            },
                            type: "button",
                            popoverTarget: containedPreview ? void 0 : panelId,
                            onClick: (e) => {
                              if (containedPreview) {
                                setOpenGroupId(
                                  (prev) => prev === group.id ? null : group.id
                                );
                                return;
                              }
                              syncDropdownPosition(group.id);
                              if (typeof popoverRefs.current[group.id]?.showPopover !== "function") {
                                e.preventDefault();
                                setOpenGroupId(
                                  (prev) => prev === group.id ? null : group.id
                                );
                              }
                            },
                            "aria-expanded": isOpen,
                            "aria-controls": panelId,
                            className: `relative inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${isOpen || group.active ? "bg-accent-soft/75 text-ink" : "text-ink-secondary hover:bg-surface-elevated/80 hover:text-ink"}`,
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsx("span", { children: group.label }),
                              group.active && /* @__PURE__ */ jsxRuntime.jsx(
                                "span",
                                {
                                  "aria-hidden": "true",
                                  className: "h-1.5 w-1.5 rounded-full bg-accent shrink-0"
                                }
                              ),
                              /* @__PURE__ */ jsxRuntime.jsx(
                                lucideReact.ChevronDown,
                                {
                                  className: `h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? "rotate-180 text-accent" : ""}`
                                }
                              )
                            ]
                          }
                        ),
                        containedPreview ? isOpen && /* @__PURE__ */ jsxRuntime.jsx(
                          "div",
                          {
                            id: panelId,
                            className: "absolute left-1/2 top-12 z-50 w-76 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-rim bg-surface/96 p-3.5 shadow-elevation backdrop-blur-2xl",
                            children: renderGroupPanelBody()
                          }
                        ) : /* @__PURE__ */ jsxRuntime.jsx(
                          "div",
                          {
                            ref: (node) => {
                              popoverRefs.current[group.id] = node;
                            },
                            id: panelId,
                            popover: "auto",
                            onToggle: (event) => {
                              const nativeEv = event.nativeEvent;
                              const nextOpen = nativeEv.newState === "open";
                              if (nextOpen) {
                                syncDropdownPosition(group.id);
                                setOpenGroupId(group.id);
                              } else {
                                setOpenGroupId(
                                  (prev) => prev === group.id ? null : prev
                                );
                              }
                            },
                            style: coords ? {
                              top: `${coords.top}px`,
                              left: `${coords.left}px`,
                              right: "auto",
                              bottom: "auto"
                            } : void 0,
                            className: "ds-native-popover fixed m-0 w-76 max-w-[calc(100vw-2rem)] rounded-2xl border border-rim bg-surface/96 p-3.5 text-ink shadow-elevation backdrop-blur-2xl",
                            children: renderGroupPanelBody()
                          }
                        )
                      ] }, group.id);
                    }),
                    directLinks.map((link) => /* @__PURE__ */ jsxRuntime.jsx(
                      AppLink_default,
                      {
                        href: link.href,
                        onHoverHref,
                        onClick: (e) => handleItemNavigate(e, link.href),
                        className: `inline-flex h-9 items-center px-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${link.active ? "text-ink underline decoration-accent decoration-2 underline-offset-4" : "text-ink-secondary hover:text-ink hover:underline hover:underline-offset-4"}`,
                        children: link.label
                      },
                      link.id
                    ))
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-1.5 sm:gap-2 shrink-0", children: [
                onOpenSearch && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        closeAll();
                        onOpenSearch();
                      },
                      title: `${searchLabel} (${searchShortcutHint})`,
                      "aria-label": `${searchLabel} (${searchShortcutHint})`,
                      className: "inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-full border border-rim bg-canvas/75 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-elevated hover:text-ink md:h-9 md:w-auto md:px-3 whitespace-nowrap shrink-0",
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: "h-4 w-4 text-accent md:h-3.5 md:w-3.5 shrink-0" }),
                        /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: "hidden font-mono text-[11px] text-ink-muted md:inline", children: searchShortcutHint })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "span",
                    {
                      "aria-hidden": "true",
                      className: "hidden h-4 w-px bg-rim md:inline-block"
                    }
                  )
                ] }),
                locales && activeLocale && onSelectLocale && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "hidden md:block", children: /* @__PURE__ */ jsxRuntime.jsx(
                  LocaleSwitcher,
                  {
                    locales,
                    activeLocale,
                    onSelectLocale: (code) => {
                      setOpenGroupId(null);
                      onSelectLocale(code);
                    },
                    open: openGroupId === "__locale__",
                    onOpenChange: (nextOpen) => setOpenGroupId(nextOpen ? "__locale__" : null)
                  }
                ) }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: onToggleTheme,
                    onPointerEnter: warmOppositeThemeLayers,
                    onFocus: warmOppositeThemeLayers,
                    title: themeToggleLabel,
                    "aria-label": themeToggleLabel,
                    className: "inline-flex h-10 w-10 items-center justify-center rounded-full border border-rim bg-canvas/75 text-ink transition-colors hover:bg-surface-elevated md:h-9 md:w-9 shrink-0",
                    children: isDark ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Moon, { className: "h-4 w-4 text-accent md:h-3.5 md:w-3.5" }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Sun, { className: "h-4 w-4 text-accent md:h-3.5 md:w-3.5" })
                  }
                ),
                primaryAction && (primaryAction.href ? /* @__PURE__ */ jsxRuntime.jsx(
                  AppLink_default,
                  {
                    href: primaryAction.href,
                    onClick: (e) => handleItemNavigate(e, primaryAction.href),
                    className: "hidden sm:inline-flex h-9 items-center rounded-full bg-ink px-4 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap shrink-0",
                    children: primaryAction.label
                  }
                ) : /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: primaryAction.onClick,
                    className: "hidden sm:inline-flex h-9 items-center rounded-full bg-ink px-4 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap shrink-0",
                    children: primaryAction.label
                  }
                )),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setOpenGroupId(null);
                      setMobileOpen((prev) => !prev);
                    },
                    "aria-expanded": mobileOpen,
                    "aria-label": mobileOpen ? closeMenuLabel : openMenuLabel,
                    className: "inline-flex h-10 w-10 items-center justify-center rounded-full border border-rim bg-canvas/75 text-ink transition-colors hover:bg-surface-elevated md:hidden shrink-0",
                    children: mobileOpen ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Menu, { className: "h-4 w-4" })
                  }
                )
              ] }),
              clampedProgress !== null && /* @__PURE__ */ jsxRuntime.jsx(
                "div",
                {
                  "aria-hidden": "true",
                  className: "pointer-events-none absolute inset-x-5 bottom-0 h-[1.5px] overflow-hidden rounded-full sm:inset-x-6",
                  children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: "nb-reading-progress h-full w-full bg-accent" })
                }
              )
            ] })
          }
        ),
        containedPreview ? mobileOpen && /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            role: "region",
            "aria-label": "Mobile Navigation",
            className: "mt-3 rounded-2xl border border-rim bg-surface/96 p-4 shadow-elevation backdrop-blur-2xl md:hidden",
            children: renderMobileSheetContent()
          }
        ) : /* @__PURE__ */ jsxRuntime.jsxs(
          "dialog",
          {
            ref: mobileDialogRef,
            "data-ds-no-print": "true",
            "aria-label": "Mobile Navigation",
            ...{ closedby: "any" },
            className: "ds-native-modal fixed inset-x-3 top-20 bottom-4 m-0 max-h-[calc(100dvh-6rem)] w-[calc(100%-1.5rem)] max-w-none flex-col overflow-hidden rounded-2xl border border-rim bg-surface/96 p-0 text-ink shadow-elevation backdrop-blur-2xl open:flex md:hidden",
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between border-b border-rim px-4 py-3", children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-serif text-base font-semibold text-ink", children: brandName }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => mobileDialogRef.current?.close(),
                    "aria-label": closeMenuLabel,
                    className: "inline-flex h-9 w-9 items-center justify-center rounded-full border border-rim bg-canvas/75 text-ink transition-colors hover:bg-surface-elevated",
                    children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-4 w-4" })
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 overflow-y-auto p-4", children: renderMobileSheetContent() })
            ]
          }
        )
      ]
    }
  );
}

exports.UmbrellaFloatingNav = UmbrellaFloatingNav;
//# sourceMappingURL=UmbrellaFloatingNav.cjs.map
//# sourceMappingURL=UmbrellaFloatingNav.cjs.map