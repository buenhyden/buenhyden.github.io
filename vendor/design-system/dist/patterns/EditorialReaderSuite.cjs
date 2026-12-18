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
function hasText(value) {
  return Boolean(value && value.trim().length > 0);
}
function formatTwoDigit(num) {
  return String(num).padStart(2, "0");
}
function ScalableToc({
  sections,
  activeSectionId,
  title = "Table of Contents",
  maxCollapsedItems = 6,
  expandLabel = (total) => `Show all ${total} sections`,
  collapseLabel = "Collapse sections",
  tone = "category",
  className = ""
}) {
  const [isExpanded, setIsExpanded] = react.useState(false);
  const navRef = react.useRef(null);
  const validSections = sections.filter((s) => hasText(s.heading));
  const totalCount = validSections.length;
  const rawActiveIdx = validSections.findIndex((s) => s.id === activeSectionId);
  const activeIdx = rawActiveIdx >= 0 ? rawActiveIdx : 0;
  const hasOverflow = totalCount > maxCollapsedItems;
  react.useEffect(() => {
    if (!isExpanded || !hasOverflow) return;
    const navEl = navRef.current;
    if (!navEl) return;
    const activeLink = navEl.querySelector(
      '[aria-current="location"]'
    );
    if (!activeLink) return;
    const targetTop = activeLink.offsetTop - navEl.clientHeight / 2 + activeLink.clientHeight / 2;
    navEl.scrollTo({
      top: Math.max(0, targetTop),
      behavior: "smooth"
    });
  }, [activeSectionId, hasOverflow, isExpanded]);
  if (totalCount === 0) return null;
  const windowStart = hasOverflow && !isExpanded ? Math.max(0, Math.min(activeIdx - 2, totalCount - maxCollapsedItems)) : 0;
  const windowEnd = hasOverflow && !isExpanded ? Math.min(totalCount, windowStart + maxCollapsedItems) : totalCount;
  const visibleEntries = validSections.slice(windowStart, windowEnd).map((sec, offset) => ({
    sec,
    originalIndex: windowStart + offset
  }));
  const hiddenBefore = windowStart;
  const hiddenAfter = totalCount - windowEnd;
  const accentTextClass = tone === "category" ? "text-category" : "text-accent";
  const activeBgClass = tone === "category" ? "bg-category-soft font-semibold text-category" : "bg-accent-soft font-semibold text-accent";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `w-full rounded-2xl border border-rim bg-canvas-subtle/50 p-6 shadow-none space-y-4 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between gap-2 border-b border-rim pb-3.5", children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "span",
            {
              className: `inline-flex items-center gap-2 font-mono text-xs font-medium ${accentTextClass}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ListTree, { className: "h-3.5 w-3.5 shrink-0" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: title })
              ]
            }
          ),
          totalCount > 1 && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "font-mono text-xs tabular-nums text-ink-muted", children: [
            formatTwoDigit(activeIdx + 1),
            " / ",
            formatTwoDigit(totalCount)
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs(
          "nav",
          {
            ref: navRef,
            "aria-label": title,
            className: `space-y-1.5 ${isExpanded && hasOverflow ? "max-h-[min(40vh,320px)] overflow-y-auto overscroll-contain pr-1" : ""}`,
            children: [
              hiddenBefore > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
                "p",
                {
                  "aria-hidden": "true",
                  className: "px-2 font-mono text-[11px] tabular-nums text-ink-muted",
                  children: [
                    "\xB7\xB7\xB7 +",
                    hiddenBefore
                  ]
                }
              ),
              visibleEntries.map(({ sec, originalIndex }) => {
                const isCurrent = sec.id === activeSectionId;
                return /* @__PURE__ */ jsxRuntime.jsxs(
                  "a",
                  {
                    href: `#${sec.id}`,
                    "aria-current": isCurrent ? "location" : void 0,
                    className: `flex items-baseline gap-2 rounded-lg px-2 py-1.5 text-xs leading-relaxed transition-colors ${isCurrent ? activeBgClass : "text-ink-secondary hover:text-ink"}`,
                    children: [
                      /* @__PURE__ */ jsxRuntime.jsxs(
                        "span",
                        {
                          className: `font-mono text-xs tabular-nums ${accentTextClass} shrink-0`,
                          children: [
                            formatTwoDigit(originalIndex + 1),
                            "."
                          ]
                        }
                      ),
                      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "line-clamp-2", children: sec.heading })
                    ]
                  },
                  sec.id
                );
              }),
              hiddenAfter > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
                "p",
                {
                  "aria-hidden": "true",
                  className: "px-2 font-mono text-[11px] tabular-nums text-ink-muted",
                  children: [
                    "\xB7\xB7\xB7 +",
                    hiddenAfter
                  ]
                }
              )
            ]
          }
        ),
        hasOverflow && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "border-t border-rim pt-3", children: /* @__PURE__ */ jsxRuntime.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setIsExpanded((prev) => !prev),
            "aria-expanded": isExpanded,
            className: "inline-flex min-h-8 w-full items-center justify-between gap-2 rounded-lg px-2 py-1 font-mono text-xs text-ink-secondary transition-colors hover:bg-surface hover:text-ink whitespace-nowrap",
            children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: isExpanded ? collapseLabel : expandLabel(totalCount) }),
              /* @__PURE__ */ jsxRuntime.jsx(
                lucideReact.ChevronDown,
                {
                  className: `h-3.5 w-3.5 ${accentTextClass} transition-transform duration-200 shrink-0 ${isExpanded ? "rotate-180" : ""}`
                }
              )
            ]
          }
        ) })
      ]
    }
  );
}
function DualThemeCodeBlock({
  code,
  filename,
  language,
  caption,
  copyLabel = "Copy",
  copiedLabel = "Copied",
  copiedAnnouncement,
  tone = "category",
  className = ""
}) {
  const [copied, setCopied] = react.useState(false);
  const preRef = react.useRef(null);
  const [scrollShadows, setScrollShadows] = react.useState({ left: false, right: false });
  const syncScrollShadows = react.useCallback(() => {
    const el = preRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    const nextLeft = el.scrollLeft > 4;
    const nextRight = maxScrollLeft - el.scrollLeft > 4;
    setScrollShadows(
      (prev) => prev.left === nextLeft && prev.right === nextRight ? prev : { left: nextLeft, right: nextRight }
    );
  }, []);
  react.useEffect(() => {
    const el = preRef.current;
    if (!el) return;
    const rafId = window.requestAnimationFrame(syncScrollShadows);
    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        syncScrollShadows();
      });
      resizeObserver.observe(el);
    }
    window.addEventListener("resize", syncScrollShadows);
    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", syncScrollShadows);
    };
  }, [code, syncScrollShadows]);
  if (!hasText(code)) return null;
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
    }
  };
  const accentTextClass = tone === "category" ? "text-category" : "text-accent";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `my-8 w-full overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/45 shadow-none ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between gap-3 border-b border-rim bg-canvas-subtle/75 px-4 py-3 sm:px-5", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-w-0 items-center gap-2 font-mono text-xs text-ink", children: [
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Terminal, { className: `h-3.5 w-3.5 ${accentTextClass} shrink-0` }),
            hasText(filename) && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: filename }),
            hasText(language) && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-ink-muted shrink-0", children: hasText(filename) ? `\xB7 ${language}` : language })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: handleCopy,
              className: "inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-rim bg-surface px-2.5 py-1 font-mono text-[11px] text-ink-secondary transition-colors hover:text-ink whitespace-nowrap shrink-0",
              children: copied ? /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Check, { className: `h-3 w-3 ${accentTextClass}` }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: copiedLabel })
              ] }) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Copy, { className: "h-3 w-3" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: copyLabel })
              ] })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { role: "status", "aria-live": "polite", className: "sr-only", children: copied ? copiedAnnouncement ?? `Copied ${filename || language || "code"} snippet` : "" }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative w-full", children: [
          scrollShadows.left && /* @__PURE__ */ jsxRuntime.jsx(
            "div",
            {
              "aria-hidden": "true",
              className: "pointer-events-none absolute inset-y-0 left-0 z-10 w-7 bg-gradient-to-r from-surface/90 to-transparent"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "pre",
            {
              ref: preRef,
              onScroll: syncScrollShadows,
              className: "w-full overflow-x-auto p-4 font-mono text-xs leading-[1.75] text-ink sm:p-6",
              children: /* @__PURE__ */ jsxRuntime.jsx("code", { children: code })
            }
          ),
          scrollShadows.right && /* @__PURE__ */ jsxRuntime.jsx(
            "div",
            {
              "aria-hidden": "true",
              className: "pointer-events-none absolute inset-y-0 right-0 z-10 w-7 bg-gradient-to-l from-surface/90 to-transparent"
            }
          )
        ] }),
        hasText(caption) && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "border-t border-rim bg-canvas-subtle/60 px-4 py-2.5 text-xs text-ink-muted sm:px-5", children: caption })
      ]
    }
  );
}
function EditorialCallout(props) {
  const tone = props.tone ?? "accent";
  const accentTextClass = tone === "category" ? "text-category" : "text-accent";
  if (props.variant === "synthesis") {
    const validPoints = props.points.filter(hasText);
    if (validPoints.length === 0) return null;
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: `w-full rounded-2xl border border-rim bg-canvas-subtle/50 p-5 shadow-none sm:p-7 ${props.className ?? ""}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "p",
            {
              className: `font-mono text-xs font-medium tracking-wider ${accentTextClass}`,
              children: props.kicker
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("ul", { className: "mt-4 space-y-3 text-sm leading-relaxed text-ink", children: validPoints.map((pt, idx) => /* @__PURE__ */ jsxRuntime.jsxs("li", { className: "flex items-start gap-3", children: [
            /* @__PURE__ */ jsxRuntime.jsxs(
              "span",
              {
                className: `mt-0.5 font-mono text-xs font-semibold tabular-nums ${accentTextClass} shrink-0`,
                children: [
                  formatTwoDigit(idx + 1),
                  "."
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: pt })
          ] }, idx)) })
        ]
      }
    );
  }
  if (props.variant === "quote") {
    if (!hasText(props.quote)) return null;
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "aside",
      {
        "aria-label": props.kicker,
        className: `my-8 w-full rounded-2xl border border-rim bg-canvas-subtle/50 p-6 shadow-none sm:p-8 ${props.className ?? ""}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-rim pb-3", children: [
            /* @__PURE__ */ jsxRuntime.jsxs(
              "span",
              {
                className: `inline-flex items-center gap-1.5 font-mono text-xs font-medium tracking-wider ${accentTextClass}`,
                children: [
                  props.icon,
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: props.kicker })
                ]
              }
            ),
            hasText(props.metaRight) && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs text-ink-muted", children: props.metaRight })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("blockquote", { className: "mt-4 break-keep font-serif text-lg leading-[1.85] text-ink sm:text-[19px] [text-wrap:balance]", children: [
            "\u201C",
            props.quote,
            "\u201D"
          ] }),
          (hasText(props.attribution) || hasText(props.secondaryAttribution)) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-rim pt-3 text-xs text-ink-secondary", children: [
            hasText(props.attribution) && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-medium text-ink", children: props.attribution }),
            hasText(props.secondaryAttribution) && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs text-ink-muted", children: props.secondaryAttribution })
          ] })
        ]
      }
    );
  }
  const validCols = props.columns.filter((c) => hasText(c.body));
  if (!hasText(props.title) || validCols.length === 0) return null;
  const gridClass = validCols.length === 1 ? "md:grid-cols-1" : validCols.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "section",
    {
      "aria-label": props.title,
      className: `my-8 w-full rounded-2xl border border-rim bg-canvas-subtle/50 p-5 shadow-none sm:p-7 ${props.className ?? ""}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-rim pb-3.5", children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "span",
            {
              className: `inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wider ${accentTextClass}`,
              children: [
                props.icon,
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: props.kicker })
              ]
            }
          ),
          hasText(props.metaRight) && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs tabular-nums text-ink-muted", children: props.metaRight })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-3.5 break-keep font-serif text-lg font-semibold text-ink sm:text-xl [text-wrap:balance]", children: props.title }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: `mt-5 grid grid-cols-1 gap-5 ${gridClass} md:gap-6`, children: validCols.map((col, idx) => /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            className: idx === 0 ? "space-y-1.5" : "space-y-1.5 border-t border-rim pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5",
            children: [
              /* @__PURE__ */ jsxRuntime.jsx(
                "p",
                {
                  className: `font-mono text-xs font-semibold ${col.emphasized ? accentTextClass : "text-ink-muted"}`,
                  children: col.label
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(
                "p",
                {
                  className: `text-xs leading-relaxed sm:text-[13px] ${col.emphasized ? "text-ink" : "text-ink-secondary"}`,
                  children: col.body
                }
              )
            ]
          },
          col.id
        )) }),
        hasText(props.footnoteText) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-5 border-t border-rim pt-3.5 text-xs", children: [
          hasText(props.footnoteLabel) && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: `font-mono text-xs font-semibold ${accentTextClass}`, children: [
            props.footnoteLabel,
            ":",
            " "
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "leading-relaxed text-ink-secondary", children: props.footnoteText })
        ] })
      ]
    }
  );
}
function MetadataSlipCard({
  title,
  codeBadge,
  icon,
  rows,
  footerSlot,
  tone = "category",
  className = ""
}) {
  const validRows = rows.filter((r) => hasText(r.value));
  if (validRows.length === 0 && !footerSlot) return null;
  const accentTextClass = tone === "category" ? "text-category" : "text-accent";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `w-full rounded-2xl border border-rim bg-canvas-subtle/50 p-6 shadow-none space-y-4 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between gap-2 border-b border-rim pb-3.5", children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "span",
            {
              className: `inline-flex items-center gap-1.5 font-mono text-xs font-medium ${accentTextClass}`,
              children: [
                icon,
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: title })
              ]
            }
          ),
          hasText(codeBadge) && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs tabular-nums text-ink-muted", children: codeBadge })
        ] }),
        validRows.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "space-y-3 text-xs", children: validRows.map((row, idx) => {
          const showDivider = Boolean(row.dividerBefore && idx > 0);
          const valueClass = [
            row.emphasized ? `font-semibold ${accentTextClass}` : "text-ink",
            row.serif ? "break-keep font-serif text-sm font-semibold leading-snug" : "",
            row.mono ? "font-mono tabular-nums" : ""
          ].filter(Boolean).join(" ");
          if (row.layout === "stacked") {
            return /* @__PURE__ */ jsxRuntime.jsxs(
              "div",
              {
                className: `space-y-1 ${showDivider ? "border-t border-rim pt-3" : ""}`,
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs text-ink-muted", children: row.label }),
                  /* @__PURE__ */ jsxRuntime.jsx("p", { className: `leading-relaxed ${valueClass}`, children: row.value })
                ]
              },
              row.id
            );
          }
          return /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: `flex items-baseline justify-between gap-3 ${showDivider ? "border-t border-rim pt-3" : ""}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs text-ink-muted", children: row.label }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: valueClass, children: row.value })
              ]
            },
            row.id
          );
        }) }),
        footerSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "border-t border-rim pt-4", children: footerSlot })
      ]
    }
  );
}
function PrevNextBridge({
  prev,
  next,
  ariaLabel = "Previous and Next Navigation",
  onHoverHref,
  className = ""
}) {
  if (!prev && !next) return null;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "nav",
    {
      "aria-label": ariaLabel,
      className: `grid w-full grid-cols-1 gap-4 sm:grid-cols-2 ${className}`,
      children: [
        prev ? /* @__PURE__ */ jsxRuntime.jsxs(
          AppLink_default,
          {
            href: prev.href,
            onHoverHref,
            "data-category": prev.categoryTone,
            className: "group flex w-full flex-col justify-between rounded-2xl border border-rim bg-canvas-subtle/40 p-5 text-left shadow-none transition-colors hover:border-category hover:bg-surface-elevated",
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-ink-muted tabular-nums", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowLeft, { className: "h-3 w-3 shrink-0" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: prev.directionLabel }),
                hasText(prev.badgeText) && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-semibold text-category", children: prev.badgeText })
                ] }),
                hasText(prev.codeText) && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: prev.codeText })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2 line-clamp-2 break-keep font-serif text-base font-semibold leading-snug text-ink transition-colors group-hover:text-category", children: prev.title })
            ]
          }
        ) : /* @__PURE__ */ jsxRuntime.jsx("div", { className: "hidden sm:block", "aria-hidden": "true" }),
        next && /* @__PURE__ */ jsxRuntime.jsxs(
          AppLink_default,
          {
            href: next.href,
            onHoverHref,
            "data-category": next.categoryTone,
            className: "group flex w-full flex-col justify-between rounded-2xl border border-rim bg-canvas-subtle/40 p-5 text-left shadow-none transition-colors hover:border-category hover:bg-surface-elevated sm:items-end sm:text-right",
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-ink-muted tabular-nums sm:justify-end", children: [
                hasText(next.codeText) && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: next.codeText }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" })
                ] }),
                hasText(next.badgeText) && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-semibold text-category", children: next.badgeText }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: next.directionLabel }),
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3 w-3 shrink-0" })
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2 line-clamp-2 break-keep font-serif text-base font-semibold leading-snug text-ink transition-colors group-hover:text-category", children: next.title })
            ]
          }
        )
      ]
    }
  );
}

exports.DualThemeCodeBlock = DualThemeCodeBlock;
exports.EditorialCallout = EditorialCallout;
exports.MetadataSlipCard = MetadataSlipCard;
exports.PrevNextBridge = PrevNextBridge;
exports.ScalableToc = ScalableToc;
//# sourceMappingURL=EditorialReaderSuite.cjs.map
//# sourceMappingURL=EditorialReaderSuite.cjs.map