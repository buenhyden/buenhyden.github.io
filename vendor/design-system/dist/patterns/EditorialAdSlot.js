"use client";
import { useRef, useState, useEffect, useCallback } from 'react';
import { Layers, ArrowUpRight } from 'lucide-react';
import NextLink from 'next/link';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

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
  const handlePointerEnter = useCallback(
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
  return /* @__PURE__ */ jsx(
    NextLink,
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
  const slotRef = useRef(null);
  const [isActivated, setIsActivated] = useState(
    () => typeof IntersectionObserver === "undefined"
  );
  useEffect(() => {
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
  return /* @__PURE__ */ jsx(
    "aside",
    {
      ref: slotRef,
      "data-ds-block": "editorial-ad",
      "aria-label": ariaLabel,
      className: `flex ${geometryClass} w-full flex-col justify-between gap-3 rounded-2xl border border-rim bg-canvas-subtle/50 p-5 shadow-none ${className}`,
      children: isActivated ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(
          "div",
          {
            className: `flex items-center justify-between gap-2 font-mono text-[10px] tracking-wider ${tone === "sponsored" ? "text-ink-muted" : "text-accent"}`,
            children: /* @__PURE__ */ jsxs("span", { className: "inline-flex min-w-0 items-center gap-1.5 truncate", children: [
              tone === "house" && /* @__PURE__ */ jsx(Layers, { className: "h-3 w-3 shrink-0" }),
              /* @__PURE__ */ jsx("span", { className: "truncate", children: kicker })
            ] })
          }
        ),
        /* @__PURE__ */ jsxs(
          "div",
          {
            className: `flex ${isSidebar ? "flex-col items-start gap-3" : "flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"}`,
            children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsx("p", { className: "break-keep font-serif text-base font-semibold text-ink", children: title }),
                /* @__PURE__ */ jsx("p", { className: "mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary", children: description })
              ] }),
              external ? /* @__PURE__ */ jsxs(
                "a",
                {
                  href: ctaHref,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  className: ctaClasses,
                  children: [
                    /* @__PURE__ */ jsx("span", { children: ctaLabel }),
                    /* @__PURE__ */ jsx(
                      ArrowUpRight,
                      {
                        className: `h-3.5 w-3.5 ${tone === "sponsored" ? "text-accent" : ""}`
                      }
                    )
                  ]
                }
              ) : /* @__PURE__ */ jsxs(AppLink_default, { href: ctaHref, className: ctaClasses, children: [
                /* @__PURE__ */ jsx("span", { children: ctaLabel }),
                /* @__PURE__ */ jsx(ArrowUpRight, { className: "h-3.5 w-3.5" })
              ] })
            ]
          }
        )
      ] }) : /* @__PURE__ */ jsx(
        "div",
        {
          "aria-hidden": "true",
          className: "flex h-full w-full items-center justify-between",
          children: /* @__PURE__ */ jsx("span", { className: "font-mono text-[10px] text-ink-muted", children: kicker })
        }
      )
    }
  );
}

export { EditorialAdSlot };
//# sourceMappingURL=EditorialAdSlot.js.map
//# sourceMappingURL=EditorialAdSlot.js.map