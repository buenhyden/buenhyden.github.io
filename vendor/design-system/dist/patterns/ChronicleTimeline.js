"use client";
import React from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

function ChronicleTimeline({
  items,
  className = ""
}) {
  return /* @__PURE__ */ jsx("div", { className: `relative space-y-6 ${className}`, children: items.map((item, idx) => {
    const isLast = idx === items.length - 1;
    return /* @__PURE__ */ jsxs("div", { className: "relative pl-8", children: [
      !isLast && /* @__PURE__ */ jsx(
        "span",
        {
          "aria-hidden": "true",
          className: "pointer-events-none absolute top-[26px] -bottom-[30px] left-[6.5px] w-px bg-rim"
        }
      ),
      /* @__PURE__ */ jsx(
        "span",
        {
          "aria-hidden": "true",
          className: "absolute top-5 left-0 z-10 h-3.5 w-3.5 rounded-full border-2 border-accent bg-canvas"
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "rounded-2xl border border-rim bg-canvas-subtle/50 p-6 shadow-none", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs text-ink-muted", children: [
          /* @__PURE__ */ jsx("span", { className: "font-mono font-medium tabular-nums text-accent", children: item.period }),
          /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "\xB7" }),
          /* @__PURE__ */ jsx("span", { children: item.context })
        ] }),
        /* @__PURE__ */ jsx("h3", { className: "mt-1.5 break-keep font-serif text-xl font-semibold text-ink", children: item.role }),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm leading-relaxed text-ink-secondary", children: item.summary }),
        item.highlights.length > 0 && /* @__PURE__ */ jsx("div", { className: "mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-ink-muted", children: item.highlights.map((hl, hIdx) => /* @__PURE__ */ jsxs(React.Fragment, { children: [
          hIdx > 0 && /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "\xB7" }),
          /* @__PURE__ */ jsx("span", { children: hl })
        ] }, `${hl}-${hIdx}`)) })
      ] })
    ] }, `${item.period}-${item.role}`);
  }) });
}
var SpatialTimeline = ChronicleTimeline;

export { ChronicleTimeline, SpatialTimeline };
//# sourceMappingURL=ChronicleTimeline.js.map
//# sourceMappingURL=ChronicleTimeline.js.map