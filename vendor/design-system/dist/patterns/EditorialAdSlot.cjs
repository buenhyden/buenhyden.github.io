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
function EditorialAdSlot({
  variant = "article-footer",
  kicker,
  title,
  description,
  ctaLabel,
  ctaHref,
  external = false,
  tone = "house",
  ariaLabel = "Featured Promotion Slot",
  className = ""
}) {
  const slotRef = react.useRef(null);
  const [isActivated, setIsActivated] = react.useState(
    () => typeof IntersectionObserver === "undefined"
  );
  react.useEffect(() => {
    if (isActivated) return;
    const node = slotRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsActivated(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isActivated]);
  const isSidebar = variant === "article-sidebar" || variant === "sidebar-companion";
  const geometryClass = isSidebar ? "aspect-[16/10] min-h-[120px]" : "min-h-[120px]";
  const ctaClasses = tone === "sponsored" ? "inline-flex items-center gap-1.5 rounded-full border border-rim bg-surface px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-canvas whitespace-nowrap shrink-0" : "inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap shrink-0";
  return /* @__PURE__ */ jsxRuntime.jsx(
    "aside",
    {
      ref: slotRef,
      "data-ds-block": "editorial-ad",
      "aria-label": ariaLabel,
      className: `flex ${geometryClass} w-full flex-col justify-between gap-3 rounded-2xl border border-rim bg-canvas-subtle/50 p-5 shadow-none ${className}`,
      children: isActivated ? /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: `flex items-center justify-between gap-2 font-mono text-[10px] tracking-wider ${tone === "sponsored" ? "text-ink-muted" : "text-accent"}`,
            children: /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex min-w-0 items-center gap-1.5 truncate", children: [
              tone === "house" && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Layers, { className: "h-3 w-3 shrink-0" }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: kicker })
            ] })
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            className: `flex ${isSidebar ? "flex-col items-start gap-3" : "flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"}`,
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "break-keep font-serif text-base font-semibold text-ink", children: title }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary", children: description })
              ] }),
              external ? /* @__PURE__ */ jsxRuntime.jsxs(
                "a",
                {
                  href: ctaHref,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  className: ctaClasses,
                  children: [
                    /* @__PURE__ */ jsxRuntime.jsx("span", { children: ctaLabel }),
                    /* @__PURE__ */ jsxRuntime.jsx(
                      lucideReact.ArrowUpRight,
                      {
                        className: `h-3.5 w-3.5 ${tone === "sponsored" ? "text-accent" : ""}`
                      }
                    )
                  ]
                }
              ) : /* @__PURE__ */ jsxRuntime.jsxs(AppLink_default, { href: ctaHref, className: ctaClasses, children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: ctaLabel }),
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5" })
              ] })
            ]
          }
        )
      ] }) : /* @__PURE__ */ jsxRuntime.jsx(
        "div",
        {
          "aria-hidden": "true",
          className: "flex h-full w-full items-center justify-between",
          children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[10px] text-ink-muted", children: kicker })
        }
      )
    }
  );
}

exports.EditorialAdSlot = EditorialAdSlot;
//# sourceMappingURL=EditorialAdSlot.cjs.map
//# sourceMappingURL=EditorialAdSlot.cjs.map