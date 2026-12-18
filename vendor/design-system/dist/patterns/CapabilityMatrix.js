"use client";
import React2, { useCallback } from 'react';
import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { jsx, jsxs } from 'react/jsx-runtime';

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
function CapabilityMatrix({
  items,
  columns = 2,
  className = ""
}) {
  const handlePointerMove = useCallback(
    (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty(
        "--spot-x",
        `${(e.clientX - rect.left).toFixed(1)}px`
      );
      e.currentTarget.style.setProperty(
        "--spot-y",
        `${(e.clientY - rect.top).toFixed(1)}px`
      );
    },
    []
  );
  const handlePointerLeave = useCallback(
    (e) => {
      e.currentTarget.style.setProperty("--spot-x", "-400px");
      e.currentTarget.style.setProperty("--spot-y", "-400px");
    },
    []
  );
  const colClass = columns === 3 ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 md:grid-cols-2";
  return /* @__PURE__ */ jsx("div", { className: `grid gap-5 ${colClass} ${className}`, children: items.map((item) => /* @__PURE__ */ jsxs(
    "article",
    {
      onPointerMove: handlePointerMove,
      onPointerLeave: handlePointerLeave,
      className: "nb-skill-spotlight group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/50 p-6 shadow-none transition-colors hover:border-accent/50 sm:p-7",
      children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsx("span", { className: "font-mono text-xs font-semibold tabular-nums text-accent", children: item.indexLabel }),
            item.evidenceLabel && /* @__PURE__ */ jsx("span", { className: "font-mono text-[11px] tabular-nums text-ink-muted", children: item.evidenceLabel })
          ] }),
          /* @__PURE__ */ jsx("h3", { className: "mt-2.5 break-keep font-serif text-xl font-semibold text-ink transition-colors group-hover:text-accent", children: item.href ? /* @__PURE__ */ jsx(
            AppLink_default,
            {
              href: item.href,
              className: "after:absolute after:inset-0 after:z-10",
              children: item.title
            }
          ) : item.title }),
          /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm leading-relaxed text-ink-secondary", children: item.summary })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rim pt-4 text-xs", children: [
          /* @__PURE__ */ jsx("div", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-ink-muted", children: item.stackItems.map((tech, idx) => /* @__PURE__ */ jsxs(React2.Fragment, { children: [
            idx > 0 && /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "\xB7" }),
            /* @__PURE__ */ jsx("span", { children: tech })
          ] }, `${tech}-${idx}`)) }),
          item.ctaLabel && /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 font-mono font-medium text-accent whitespace-nowrap", children: [
            /* @__PURE__ */ jsx("span", { children: item.ctaLabel }),
            /* @__PURE__ */ jsx(ArrowRight, { className: "h-3.5 w-3.5 transition-transform group-hover:translate-x-1" })
          ] })
        ] })
      ]
    },
    item.id
  )) });
}

export { CapabilityMatrix };
//# sourceMappingURL=CapabilityMatrix.js.map
//# sourceMappingURL=CapabilityMatrix.js.map