"use client";
'use strict';

var lucideReact = require('lucide-react');
var react = require('react');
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
function PhaseSeriesRoadmap({
  groups,
  onHoverHref,
  className = ""
}) {
  if (groups.length === 0) return null;
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: `w-full space-y-6 ${className}`, children: groups.map((group) => {
    const colClass = group.steps.length <= 2 ? "lg:grid-cols-2" : group.steps.length === 3 ? "lg:grid-cols-3" : "md:grid-cols-2 lg:grid-cols-4";
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "article",
      {
        "data-category": group.categoryTone,
        className: "w-full overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/50 shadow-none",
        children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col justify-between gap-3 border-b border-rim px-5 py-4 sm:flex-row sm:items-center sm:px-6", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
              (group.kicker || group.progressSummary) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2 font-mono text-xs text-accent", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Layers, { className: "h-3.5 w-3.5 shrink-0" }),
                group.kicker && /* @__PURE__ */ jsxRuntime.jsx("span", { children: group.kicker }),
                group.kicker && group.progressSummary && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "text-ink-muted", children: "\xB7" }),
                group.progressSummary && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "tabular-nums text-ink-muted", children: group.progressSummary })
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-1 break-keep font-serif text-lg font-semibold text-ink sm:text-xl", children: group.title }),
              group.subtitle && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs leading-relaxed text-ink-secondary", children: group.subtitle })
            ] }),
            group.primaryHref && group.primaryCtaLabel && /* @__PURE__ */ jsxRuntime.jsxs(
              AppLink_default,
              {
                href: group.primaryHref,
                onHoverHref,
                className: "inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-rim bg-surface px-3.5 py-1.5 font-mono text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap shrink-0",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: group.primaryCtaLabel }),
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5 text-accent shrink-0" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "div",
            {
              className: `grid grid-cols-1 divide-y divide-rim ${colClass} lg:divide-y-0 lg:divide-x`,
              children: group.steps.map((step) => {
                const hasEntries = step.entries.length > 0;
                return /* @__PURE__ */ jsxRuntime.jsx(
                  "div",
                  {
                    className: `flex flex-col justify-between p-5 ${hasEntries ? "bg-surface/35" : "bg-canvas/35 opacity-75"}`,
                    children: /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between gap-2 border-b border-rim/70 pb-2.5", children: [
                        /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "font-mono text-xs font-semibold tabular-nums text-accent", children: [
                          step.stepNumberLabel,
                          ". ",
                          step.phaseTitle
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] tabular-nums text-ink-muted", children: step.entries.length })
                      ] }),
                      hasEntries ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-3.5 space-y-3", children: step.entries.map((entry) => {
                        const body = /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                          (entry.code || entry.milestone) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-ink-muted tabular-nums", children: [
                            entry.code && /* @__PURE__ */ jsxRuntime.jsx("span", { children: entry.code }),
                            entry.code && entry.milestone && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                            entry.milestone && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-accent", children: entry.milestone })
                          ] }),
                          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 break-keep font-serif text-sm font-semibold leading-snug text-ink transition-colors group-hover/entry:text-accent", children: entry.title }),
                          entry.summary && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary", children: entry.summary }),
                          (entry.date || entry.metaRight) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-2 flex items-center justify-between gap-2 font-mono text-[11px] text-ink-muted tabular-nums", children: [
                            /* @__PURE__ */ jsxRuntime.jsx("span", { children: entry.date ?? "" }),
                            entry.metaRight && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1 text-accent", children: [
                              /* @__PURE__ */ jsxRuntime.jsx("span", { children: entry.metaRight }),
                              entry.href && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3 w-3 shrink-0" })
                            ] })
                          ] })
                        ] });
                        return entry.href ? /* @__PURE__ */ jsxRuntime.jsx(
                          AppLink_default,
                          {
                            href: entry.href,
                            onHoverHref,
                            className: "group/entry block rounded-xl border border-transparent p-2 -mx-2 transition-colors hover:border-rim hover:bg-surface",
                            children: body
                          },
                          entry.id
                        ) : /* @__PURE__ */ jsxRuntime.jsx("div", { className: "py-1", children: body }, entry.id);
                      }) }) : /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-4 font-mono text-xs text-ink-muted", children: step.emptyPlaceholder ?? "Planned" })
                    ] })
                  },
                  step.id
                );
              })
            }
          )
        ]
      },
      group.id
    );
  }) });
}

exports.PhaseSeriesRoadmap = PhaseSeriesRoadmap;
//# sourceMappingURL=PhaseSeriesRoadmap.cjs.map
//# sourceMappingURL=PhaseSeriesRoadmap.cjs.map