"use client";
'use strict';

var react = require('react');
var lucideReact = require('lucide-react');
var NextLink = require('next/link');
var jsxRuntime = require('react/jsx-runtime');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var NextLink__default = /*#__PURE__*/_interopDefault(NextLink);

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
function SectionSubNav({
  items,
  ariaLabel,
  trailingSlot,
  onHoverHref,
  className = ""
}) {
  if (items.length === 0) return null;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "nav",
    {
      "aria-label": ariaLabel,
      className: `mb-8 flex w-full flex-wrap items-center justify-between gap-3 border-b border-rim pb-5 sm:mb-10 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "nb-no-scrollbar nb-scroll-fade-right flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-rim bg-canvas-subtle/50 p-1.5 shadow-none", children: items.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
          AppLink_default,
          {
            href: item.href,
            onHoverHref,
            "data-category": item.categoryTone,
            "aria-current": item.active ? "page" : void 0,
            className: `inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${item.active ? "bg-ink text-canvas" : "text-ink-secondary hover:bg-surface hover:text-ink"}`,
            children: [
              item.icon && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex shrink-0", children: item.icon }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.label }),
              item.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx(
                "span",
                {
                  className: `font-mono text-[11px] tabular-nums ${item.active ? "opacity-80" : "text-ink-muted"}`,
                  children: item.count
                }
              )
            ]
          },
          item.id
        )) }),
        trailingSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "shrink-0", children: trailingSlot })
      ]
    }
  );
}
function buildPageTokens(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const tokens = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);
  if (windowStart > 2) {
    tokens.push("ellipsis-start");
  }
  for (let p = windowStart; p <= windowEnd; p += 1) {
    tokens.push(p);
  }
  if (windowEnd < totalPages - 1) {
    tokens.push("ellipsis-end");
  }
  tokens.push(totalPages);
  return tokens;
}
function PaginationNav({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  scrollTargetId,
  prevLabel = "Prev",
  nextLabel = "Next",
  rangeSummary,
  ariaLabel = "Pagination",
  className = ""
}) {
  const tokens = react.useMemo(
    () => buildPageTokens(currentPage, totalPages),
    [currentPage, totalPages]
  );
  if (totalPages <= 1) return null;
  const goToPage = (nextPage) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === currentPage) return;
    onPageChange(clamped);
    if (scrollTargetId && typeof document !== "undefined") {
      const target = document.getElementById(scrollTargetId);
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 88;
        const reducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        window.scrollTo({
          top,
          behavior: reducedMotion ? "auto" : "smooth"
        });
      }
    }
  };
  const defaultSummary = rangeSummary ?? (totalItems !== void 0 && pageSize !== void 0 ? `${(currentPage - 1) * pageSize + 1}\u2013${Math.min(
    totalItems,
    currentPage * pageSize
  )} / ${totalItems}` : `${currentPage} / ${totalPages}`);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "nav",
    {
      "aria-label": ariaLabel,
      className: `flex flex-col items-center justify-between gap-4 border-t border-rim pt-8 sm:flex-row ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs tabular-nums text-ink-muted", children: defaultSummary }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              onClick: () => goToPage(currentPage - 1),
              disabled: currentPage <= 1,
              className: "inline-flex h-10 items-center gap-1.5 rounded-xl border border-rim bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-surface-elevated disabled:pointer-events-none disabled:opacity-40 whitespace-nowrap shrink-0",
              children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowLeft, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: prevLabel })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex items-center gap-1", children: tokens.map((token) => {
            if (typeof token !== "number") {
              return /* @__PURE__ */ jsxRuntime.jsx(
                "span",
                {
                  "aria-hidden": "true",
                  className: "inline-flex h-10 w-8 items-center justify-center font-mono text-xs text-ink-muted",
                  children: "\xB7\xB7\xB7"
                },
                token
              );
            }
            const isActive = token === currentPage;
            return /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                type: "button",
                onClick: () => goToPage(token),
                "aria-current": isActive ? "page" : void 0,
                className: `inline-flex h-10 min-w-10 items-center justify-center rounded-xl px-2.5 font-mono text-xs font-medium tabular-nums transition-colors ${isActive ? "bg-ink text-canvas" : "border border-rim bg-surface text-ink-secondary hover:bg-surface-elevated hover:text-ink"}`,
                children: token
              },
              token
            );
          }) }),
          /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              onClick: () => goToPage(currentPage + 1),
              disabled: currentPage >= totalPages,
              className: "inline-flex h-10 items-center gap-1.5 rounded-xl border border-rim bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-surface-elevated disabled:pointer-events-none disabled:opacity-40 whitespace-nowrap shrink-0",
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: nextLabel }),
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3.5 w-3.5" })
              ]
            }
          )
        ] })
      ]
    }
  );
}
function BreadcrumbTrail({
  items,
  ariaLabel = "Breadcrumb",
  trailingAction,
  onHoverHref,
  className = ""
}) {
  if (items.length === 0 && !trailingAction) return null;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("nav", { "aria-label": ariaLabel, children: /* @__PURE__ */ jsxRuntime.jsx("ol", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs", children: items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return /* @__PURE__ */ jsxRuntime.jsxs("li", { className: "inline-flex items-center gap-2", children: [
            idx > 0 && /* @__PURE__ */ jsxRuntime.jsx(
              lucideReact.ChevronRight,
              {
                "aria-hidden": "true",
                className: "h-3 w-3 text-ink-muted shrink-0"
              }
            ),
            item.href && !isLast ? /* @__PURE__ */ jsxRuntime.jsxs(
              AppLink_default,
              {
                href: item.href,
                onHoverHref,
                className: `inline-flex min-h-7 items-center gap-1.5 transition-colors hover:text-ink whitespace-nowrap ${item.isBackLink ? "font-medium text-accent" : "text-ink-secondary"}`,
                children: [
                  item.isBackLink && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowLeft, { className: "h-3.5 w-3.5 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.label }),
                  item.external && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 text-accent shrink-0" })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntime.jsx(
              "span",
              {
                "aria-current": isLast ? "page" : void 0,
                className: `whitespace-nowrap ${isLast ? "font-medium text-ink" : "text-ink-muted"}`,
                children: item.label
              }
            )
          ] }, item.id);
        }) }) }),
        trailingAction && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "shrink-0", children: trailingAction })
      ]
    }
  );
}

exports.BreadcrumbTrail = BreadcrumbTrail;
exports.PaginationNav = PaginationNav;
exports.SectionSubNav = SectionSubNav;
//# sourceMappingURL=WayfindingNav.cjs.map
//# sourceMappingURL=WayfindingNav.cjs.map