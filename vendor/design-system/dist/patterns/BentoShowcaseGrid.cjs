"use client";
'use strict';

var React2 = require('react');
var lucideReact = require('lucide-react');
var NextLink = require('next/link');
var jsxRuntime = require('react/jsx-runtime');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var React2__default = /*#__PURE__*/_interopDefault(React2);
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
  const handlePointerEnter = React2.useCallback(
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
var SPAN_CLASSES = {
  4: "lg:col-span-4",
  6: "lg:col-span-6",
  8: "lg:col-span-8",
  12: "lg:col-span-12"
};
function BentoShowcaseGrid({
  items,
  className = ""
}) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      className: `grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12 ${className}`,
      children: items.map((item) => {
        const span = item.colSpan ?? 6;
        return /* @__PURE__ */ jsxRuntime.jsxs(
          "article",
          {
            "data-category": !item.categoryTone || item.categoryTone === "neutral" ? void 0 : item.categoryTone,
            className: `group relative flex flex-col justify-between rounded-2xl border border-rim bg-canvas-subtle/50 p-6 shadow-none transition-colors hover:border-category/50 hover:bg-surface-elevated/80 sm:p-7 ${SPAN_CLASSES[span]}`,
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs font-medium text-category", children: item.kicker }),
                  item.metricValue && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "font-mono text-xs font-semibold tabular-nums text-ink", children: [
                    item.metricLabel ? `${item.metricLabel} \xB7 ` : "",
                    item.metricValue
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-2.5 break-keep font-serif text-xl font-semibold leading-snug text-ink transition-colors group-hover:text-category sm:text-2xl", children: item.href ? /* @__PURE__ */ jsxRuntime.jsx(
                  AppLink_default,
                  {
                    href: item.href,
                    className: "after:absolute after:inset-0 after:z-10",
                    children: item.title
                  }
                ) : item.title }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2.5 text-sm leading-relaxed text-ink-secondary", children: item.description })
              ] }),
              (item.metaItems?.length || item.ctaLabel) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rim pt-4 text-xs", children: [
                item.metaItems && item.metaItems.length > 0 ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-ink-muted", children: item.metaItems.map((meta, idx) => /* @__PURE__ */ jsxRuntime.jsxs(React2__default.default.Fragment, { children: [
                  idx > 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: meta })
                ] }, `${meta}-${idx}`)) }) : /* @__PURE__ */ jsxRuntime.jsx("span", {}),
                item.ctaLabel && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1 font-mono font-medium text-category whitespace-nowrap", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.ctaLabel }),
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3.5 w-3.5 transition-transform group-hover:translate-x-1" })
                ] })
              ] })
            ]
          },
          item.id
        );
      })
    }
  );
}

exports.BentoShowcaseGrid = BentoShowcaseGrid;
//# sourceMappingURL=BentoShowcaseGrid.cjs.map
//# sourceMappingURL=BentoShowcaseGrid.cjs.map