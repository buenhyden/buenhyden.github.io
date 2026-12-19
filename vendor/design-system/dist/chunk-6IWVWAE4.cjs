"use client";
'use strict';

var chunkGTWVPNYA_cjs = require('./chunk-GTWVPNYA.cjs');
var chunk6ZFHLFQ5_cjs = require('./chunk-6ZFHLFQ5.cjs');
var chunkJSIGHLTZ_cjs = require('./chunk-JSIGHLTZ.cjs');
var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

function SidebarNav({
  brandSlot,
  sections,
  footerSlot,
  collapsed = false,
  onToggleCollapse,
  collapseLabel = "Collapse sidebar",
  expandLabel = "Expand sidebar",
  ariaLabel = "Workspace navigation",
  className
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "aside",
    {
      "data-collapsed": collapsed ? "true" : "false",
      className: chunkGTWVPNYA_cjs.cn(
        "flex h-full flex-col justify-between border-r border-rim bg-surface/95 transition-[width] duration-200",
        collapsed ? "w-[72px]" : "w-64",
        className
      ),
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-1 flex-col overflow-y-auto p-3", children: [
          (brandSlot || onToggleCollapse) && /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: chunkGTWVPNYA_cjs.cn(
                "mb-4 flex items-center border-b border-rim pb-3",
                collapsed ? "justify-center" : "justify-between gap-2"
              ),
              children: [
                !collapsed && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "min-w-0 truncate", children: brandSlot }),
                onToggleCollapse && /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: onToggleCollapse,
                    "aria-label": collapsed ? expandLabel : collapseLabel,
                    "aria-expanded": !collapsed,
                    title: collapsed ? expandLabel : collapseLabel,
                    className: "inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-xl border border-rim bg-canvas-subtle/60 text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink",
                    children: collapsed ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.PanelLeftOpen, { "aria-hidden": "true", className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.PanelLeftClose, { "aria-hidden": "true", className: "h-4 w-4" })
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("nav", { "aria-label": ariaLabel, className: "space-y-5", children: sections.map((section) => /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-1", children: [
            section.heading && !collapsed && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "px-2.5 pb-1 font-mono text-xs font-medium text-ink-muted", children: section.heading }),
            /* @__PURE__ */ jsxRuntime.jsx("ul", { className: "space-y-1", children: section.items.map((item) => {
              const baseClass = chunkGTWVPNYA_cjs.cn(
                "flex min-h-11 w-full items-center rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 sm:min-h-[var(--ds-control-h,2.5rem)]",
                collapsed ? "justify-center" : "justify-between gap-2.5",
                item.disabled && "pointer-events-none opacity-45",
                item.active ? "border-accent/40 bg-accent-soft text-accent" : "border-transparent text-ink-secondary hover:bg-surface-elevated hover:text-ink"
              );
              const inner = /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "flex min-w-0 items-center gap-2.5", children: [
                  item.icon && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "inline-flex shrink-0", children: item.icon }),
                  !collapsed && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: item.label })
                ] }),
                !collapsed && item.badge !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "rounded-md border border-rim bg-canvas px-1.5 py-0.5 font-mono text-xs tabular-nums text-ink-muted shrink-0", children: item.badge })
              ] });
              return /* @__PURE__ */ jsxRuntime.jsx("li", { children: item.href && !item.disabled ? /* @__PURE__ */ jsxRuntime.jsx(
                chunkJSIGHLTZ_cjs.AppLink_default,
                {
                  href: item.href,
                  "aria-current": item.active ? "page" : void 0,
                  "aria-label": collapsed ? item.label : void 0,
                  title: collapsed ? item.label : void 0,
                  onClick: item.onClick,
                  className: baseClass,
                  children: inner
                }
              ) : /* @__PURE__ */ jsxRuntime.jsx(
                "button",
                {
                  type: "button",
                  disabled: item.disabled,
                  "aria-current": item.active ? "page" : void 0,
                  "aria-label": collapsed ? item.label : void 0,
                  title: collapsed ? item.label : void 0,
                  onClick: item.onClick,
                  className: baseClass,
                  children: inner
                }
              ) }, item.id);
            }) })
          ] }, section.id)) })
        ] }),
        footerSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "border-t border-rim p-3", children: footerSlot })
      ]
    }
  );
}
function WorkspaceTopBar({
  title,
  breadcrumbSlot,
  searchSlot,
  actionsSlot,
  onOpenMobileMenu,
  mobileMenuLabel = "Open navigation menu",
  className
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "header",
    {
      className: chunkGTWVPNYA_cjs.cn(
        "sticky top-0 z-20 flex min-h-14 w-full flex-wrap items-center justify-between gap-3 border-b border-rim bg-surface/92 px-4 py-2.5 backdrop-blur-xl sm:px-6",
        className
      ),
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-w-0 items-center gap-3", children: [
          onOpenMobileMenu && /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: onOpenMobileMenu,
              "aria-label": mobileMenuLabel,
              className: "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-rim bg-canvas-subtle/60 text-ink transition-colors hover:border-accent/55 lg:hidden",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Menu, { "aria-hidden": "true", className: "h-4 w-4" })
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
            breadcrumbSlot,
            title && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "truncate font-serif text-base font-semibold text-ink sm:text-lg", children: title })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-1 items-center justify-end gap-2.5", children: [
          searchSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "hidden w-full max-w-xs md:block", children: searchSlot }),
          actionsSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex items-center gap-2 shrink-0", children: actionsSlot })
        ] })
      ]
    }
  );
}
function BottomTabBar({
  items,
  ariaLabel = "Primary mobile navigation",
  containedPreview = false,
  className
}) {
  const visibleItems = items.slice(0, 5);
  if (visibleItems.length === 0) return null;
  return /* @__PURE__ */ jsxRuntime.jsx(
    "nav",
    {
      "aria-label": ariaLabel,
      "data-ds-no-print": "true",
      className: chunkGTWVPNYA_cjs.cn(
        "w-full border-t border-rim bg-surface/95 px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-xl",
        containedPreview ? "relative" : "fixed inset-x-0 bottom-0 z-30 lg:hidden",
        className
      ),
      children: /* @__PURE__ */ jsxRuntime.jsx("ul", { className: "mx-auto grid max-w-lg grid-flow-col auto-cols-fr gap-1", children: visibleItems.map((item) => {
        const itemClass = chunkGTWVPNYA_cjs.cn(
          "relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
          item.active ? "bg-accent-soft text-accent" : "text-ink-secondary hover:bg-surface-elevated hover:text-ink"
        );
        const body = /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
          /* @__PURE__ */ jsxRuntime.jsxs("span", { "aria-hidden": "true", className: "relative inline-flex shrink-0", children: [
            item.icon,
            item.badge !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "absolute -top-1.5 -right-3 rounded-full bg-accent px-1 font-mono text-xs leading-tight font-semibold tabular-nums text-canvas", children: item.badge })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "max-w-full truncate text-xs leading-tight", children: item.label })
        ] });
        return /* @__PURE__ */ jsxRuntime.jsx("li", { children: item.href ? /* @__PURE__ */ jsxRuntime.jsx(
          chunkJSIGHLTZ_cjs.AppLink_default,
          {
            href: item.href,
            "aria-current": item.active ? "page" : void 0,
            onClick: item.onClick,
            className: itemClass,
            children: body
          }
        ) : /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            "aria-current": item.active ? "page" : void 0,
            onClick: item.onClick,
            className: chunkGTWVPNYA_cjs.cn("w-full", itemClass),
            children: body
          }
        ) }, item.id);
      }) })
    }
  );
}
function DrawerSheet({
  open,
  onClose,
  title,
  kicker,
  description,
  side = "right",
  closeLabel = "Close drawer",
  footerSlot,
  children
}) {
  const dialogRef = react.useRef(null);
  const titleId = react.useId();
  chunk6ZFHLFQ5_cjs.useNativeDialog(dialogRef, { open, onClose });
  const geometryClass = side === "left" ? "m-0 mr-auto h-dvh max-h-dvh w-[min(90vw,400px)] max-w-none rounded-r-2xl border-r" : side === "bottom" ? "m-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-2xl border-t" : "m-0 ml-auto h-dvh max-h-dvh w-[min(90vw,420px)] max-w-none rounded-l-2xl border-l";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "dialog",
    {
      ref: dialogRef,
      "data-ds-no-print": "true",
      "data-side": side,
      "aria-labelledby": titleId,
      ...{ closedby: "any" },
      className: chunkGTWVPNYA_cjs.cn(
        "ds-native-modal ds-native-drawer flex-col overflow-hidden border-rim bg-surface/96 p-0 text-ink shadow-elevation backdrop-blur-2xl open:flex",
        geometryClass
      ),
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-start justify-between gap-4 border-b border-rim px-5 py-4", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
            kicker && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs font-medium text-accent", children: kicker }),
            /* @__PURE__ */ jsxRuntime.jsx(
              "h2",
              {
                id: titleId,
                className: "mt-0.5 break-keep font-serif text-lg font-semibold text-ink",
                children: title
              }
            ),
            description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs leading-relaxed text-ink-secondary", children: description })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: () => dialogRef.current?.close(),
              "aria-label": closeLabel,
              className: "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-rim bg-canvas-subtle/60 text-ink-secondary transition-colors hover:border-accent/55 hover:text-ink",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { "aria-hidden": "true", className: "h-4 w-4" })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 overflow-y-auto p-5", children }),
        footerSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-wrap items-center justify-end gap-2.5 border-t border-rim bg-canvas/55 px-5 py-3.5", children: footerSlot })
      ]
    }
  );
}
function AppWorkspaceShell({
  density = "comfortable",
  skipToContentLabel = "Skip to main content",
  sidebar,
  topBar,
  bottomTabBar,
  containedPreview = false,
  children,
  className
}) {
  const mainId = react.useId();
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      "data-density": density,
      className: chunkGTWVPNYA_cjs.cn(
        "relative flex w-full bg-canvas text-ink",
        containedPreview ? "min-h-[420px] flex-col overflow-hidden rounded-2xl border border-rim" : "min-h-screen flex-col",
        className
      ),
      children: [
        !containedPreview && /* @__PURE__ */ jsxRuntime.jsx(
          "a",
          {
            href: `#${mainId}`,
            className: "sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:border focus:border-accent focus:bg-surface focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-ink focus:shadow-elevation",
            children: skipToContentLabel
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-h-0 flex-1", children: [
          sidebar && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "hidden shrink-0 lg:flex", children: sidebar }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-w-0 flex-1 flex-col", children: [
            topBar,
            /* @__PURE__ */ jsxRuntime.jsx(
              "main",
              {
                id: mainId,
                tabIndex: -1,
                className: chunkGTWVPNYA_cjs.cn(
                  "flex-1 p-[var(--ds-density-pad,1.25rem)] focus:outline-none",
                  bottomTabBar && !containedPreview ? "pb-20 lg:pb-6" : ""
                ),
                children
              }
            )
          ] })
        ] }),
        bottomTabBar
      ]
    }
  );
}

exports.AppWorkspaceShell = AppWorkspaceShell;
exports.BottomTabBar = BottomTabBar;
exports.DrawerSheet = DrawerSheet;
exports.SidebarNav = SidebarNav;
exports.WorkspaceTopBar = WorkspaceTopBar;
//# sourceMappingURL=chunk-6IWVWAE4.cjs.map
