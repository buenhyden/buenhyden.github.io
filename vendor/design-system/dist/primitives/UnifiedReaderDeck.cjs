"use client";
'use strict';

var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

function UnifiedReaderDeck({
  sections = [],
  activeSectionId,
  tocHeaderLabel = "Table of Contents",
  mobileExpandLabel = "Contents & Summary",
  mobileCollapseLabel = "Hide Contents & Summary",
  mobileMetaSummary,
  children,
  companionRail,
  forceShowMobileBarInPreview = false,
  className = ""
}) {
  const [mobileExpanded, setMobileExpanded] = react.useState(false);
  const hasMobileCompanion = sections.length > 0 || Boolean(mobileMetaSummary);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `grid w-full grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0 w-full space-y-8 lg:col-span-8 lg:space-y-10", children: [
          hasMobileCompanion && /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: `w-full rounded-2xl border border-rim bg-canvas-subtle/50 shadow-none ${forceShowMobileBarInPreview ? "block" : "lg:hidden"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => setMobileExpanded((prev) => !prev),
                    "aria-expanded": mobileExpanded,
                    className: "flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-medium text-ink sm:px-5",
                    children: [
                      /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-2", children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ListTree, { className: "h-4 w-4 text-accent shrink-0" }),
                        /* @__PURE__ */ jsxRuntime.jsx("span", { children: mobileExpanded ? mobileCollapseLabel : mobileExpandLabel })
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsx(
                        lucideReact.ChevronDown,
                        {
                          className: `h-4 w-4 text-accent transition-transform duration-200 shrink-0 ${mobileExpanded ? "rotate-180" : ""}`
                        }
                      )
                    ]
                  }
                ),
                mobileExpanded && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "border-t border-rim px-4 py-4 space-y-4 sm:px-5", children: [
                  sections.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-[11px] font-medium text-accent", children: tocHeaderLabel }),
                    /* @__PURE__ */ jsxRuntime.jsx("nav", { "aria-label": tocHeaderLabel, className: "mt-2 space-y-1", children: sections.map((sec, idx) => {
                      const isCurrent = sec.id === activeSectionId;
                      return /* @__PURE__ */ jsxRuntime.jsxs(
                        "a",
                        {
                          href: `#${sec.id}`,
                          onClick: () => setMobileExpanded(false),
                          className: `flex min-h-9 items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors ${isCurrent ? "bg-accent-soft font-semibold text-ink" : "text-ink-secondary hover:bg-surface hover:text-ink"}`,
                          children: [
                            /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "font-mono text-[11px] tabular-nums text-accent shrink-0", children: [
                              String(idx + 1).padStart(2, "0"),
                              "."
                            ] }),
                            /* @__PURE__ */ jsxRuntime.jsx("span", { children: sec.heading })
                          ]
                        },
                        sec.id
                      );
                    }) })
                  ] }),
                  mobileMetaSummary && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "border-t border-rim pt-3.5 text-xs", children: mobileMetaSummary })
                ] })
              ]
            }
          ),
          children
        ] }),
        companionRail && /* @__PURE__ */ jsxRuntime.jsx(
          "aside",
          {
            "aria-label": "Companion Rail",
            className: "hidden w-full space-y-6 lg:sticky lg:top-24 lg:col-span-4 lg:block",
            children: companionRail
          }
        )
      ]
    }
  );
}

exports.UnifiedReaderDeck = UnifiedReaderDeck;
//# sourceMappingURL=UnifiedReaderDeck.cjs.map
//# sourceMappingURL=UnifiedReaderDeck.cjs.map