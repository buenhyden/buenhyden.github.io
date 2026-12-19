"use client";
'use strict';

var chunkJSIGHLTZ_cjs = require('./chunk-JSIGHLTZ.cjs');
var chunk4JKHSQ2Z_cjs = require('./chunk-4JKHSQ2Z.cjs');
var chunkFOC2O7MR_cjs = require('./chunk-FOC2O7MR.cjs');
var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

function PortalWindowCarousel({
  kicker,
  heading,
  items,
  activeTheme,
  prevAriaLabel = "Scroll slides left",
  nextAriaLabel = "Scroll slides right",
  onHoverHref,
  renderBackdrop,
  className = ""
}) {
  const ctxTheme = chunk4JKHSQ2Z_cjs.useDesignSystemTheme().theme;
  const resolvedTheme = activeTheme ?? ctxTheme;
  const scrollContainerRef = react.useRef(null);
  const prevBtnRef = react.useRef(null);
  const nextBtnRef = react.useRef(null);
  const [activeSlideIndex, setActiveSlideIndex] = react.useState(0);
  const [scrollState, setScrollState] = react.useState({ canPrev: false, canNext: items.length > 1 });
  const syncScrollBounds = react.useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    const canPrev = el.scrollLeft > 4;
    const canNext = maxScrollLeft - el.scrollLeft > 4;
    const firstCard = el.firstElementChild;
    if (firstCard && firstCard.offsetWidth > 0) {
      const step = firstCard.offsetWidth + 20;
      const estimatedIdx = Math.max(
        0,
        Math.min(items.length - 1, Math.round(el.scrollLeft / step))
      );
      setActiveSlideIndex((prev) => prev === estimatedIdx ? prev : estimatedIdx);
    }
    setScrollState((prev) => {
      if (prev.canPrev === canPrev && prev.canNext === canNext) return prev;
      if (typeof document !== "undefined") {
        if (!canPrev && document.activeElement === prevBtnRef.current && canNext) {
          nextBtnRef.current?.focus({ preventScroll: true });
        } else if (!canNext && document.activeElement === nextBtnRef.current && canPrev) {
          prevBtnRef.current?.focus({ preventScroll: true });
        }
      }
      return { canPrev, canNext };
    });
  }, [items.length]);
  react.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const rafId = window.requestAnimationFrame(syncScrollBounds);
    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        syncScrollBounds();
      });
      resizeObserver.observe(el);
    }
    window.addEventListener("resize", syncScrollBounds);
    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", syncScrollBounds);
    };
  }, [items.length, syncScrollBounds]);
  const scrollByAmount = (direction) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild;
    const step = firstCard ? firstCard.offsetWidth + 20 : Math.min(340, el.clientWidth * 0.8);
    const reducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: direction === "next" ? step : -step,
      behavior: reducedMotion ? "auto" : "smooth"
    });
  };
  const handleCardPointerMove = react.useCallback(
    (e) => {
      if (e.pointerType !== "mouse") return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) * 2 - 1;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) * 2 - 1;
      e.currentTarget.style.setProperty("--card-mx", nx.toFixed(3));
      e.currentTarget.style.setProperty("--card-my", ny.toFixed(3));
    },
    []
  );
  const handleCardPointerLeave = react.useCallback(
    (e) => {
      e.currentTarget.style.setProperty("--card-mx", "0");
      e.currentTarget.style.setProperty("--card-my", "0");
    },
    []
  );
  if (items.length === 0) return null;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "section",
    {
      role: "region",
      "aria-roledescription": "carousel",
      "aria-label": heading || kicker || "Portal carousel",
      className,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("p", { role: "status", "aria-live": "polite", className: "sr-only", children: items[activeSlideIndex] ? `${activeSlideIndex + 1} / ${items.length}: ${items[activeSlideIndex].title}` : "" }),
        (kicker || heading) && /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
          kicker && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs tracking-wide text-accent", children: kicker }),
          heading && /* @__PURE__ */ jsxRuntime.jsx("h2", { className: "mt-1.5 break-keep font-serif text-[clamp(1.375rem,2.5vw,1.875rem)] font-semibold tracking-tight text-ink [text-wrap:balance]", children: heading })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            className: `${kicker || heading ? "mt-6" : ""} flex items-center gap-2.5 sm:gap-3.5`,
            children: [
              /* @__PURE__ */ jsxRuntime.jsx(
                "button",
                {
                  ref: prevBtnRef,
                  type: "button",
                  onClick: () => scrollByAmount("prev"),
                  disabled: !scrollState.canPrev,
                  "aria-label": prevAriaLabel,
                  className: "hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-rim bg-surface/92 text-ink shadow-elevation backdrop-blur-xl transition-[transform,border-color,background-color,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 hover:border-accent hover:bg-surface-elevated active:scale-95 disabled:pointer-events-none disabled:opacity-30 sm:inline-flex sm:h-11 sm:w-11",
                  children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronLeft, { className: "h-4 w-4 sm:h-5 sm:w-5" })
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(
                "div",
                {
                  ref: scrollContainerRef,
                  onScroll: syncScrollBounds,
                  className: "nb-no-scrollbar flex min-w-0 flex-1 snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain py-1 touch-manipulation",
                  children: items.map((item, idx) => {
                    const resolvedDay = item.dayAsset ?? (item.daySrc ? { src: item.daySrc } : void 0);
                    const resolvedNight = item.nightAsset ?? (item.nightSrc ? { src: item.nightSrc } : void 0);
                    return /* @__PURE__ */ jsxRuntime.jsxs(
                      chunkJSIGHLTZ_cjs.AppLink_default,
                      {
                        href: item.href,
                        onHoverHref,
                        "aria-label": `${item.title} (${idx + 1} / ${items.length})`,
                        "data-category": item.categoryTone,
                        onPointerMove: handleCardPointerMove,
                        onPointerLeave: handleCardPointerLeave,
                        className: "group relative flex h-64 w-[min(17.5rem,86%)] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/50 text-left shadow-none transition-colors duration-200 hover:border-category/70 sm:w-[18.25rem]",
                        children: [
                          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "nb-portal-parallax pointer-events-none absolute inset-0 z-0", children: renderBackdrop ? renderBackdrop(item) : resolvedDay || resolvedNight ? /* @__PURE__ */ jsxRuntime.jsx(
                            chunkFOC2O7MR_cjs.OptimizedSystemDualLayer,
                            {
                              dayAsset: resolvedDay,
                              nightAsset: resolvedNight,
                              activeTheme: resolvedTheme,
                              sizes: "320px",
                              focalClassName: item.focalClassName || "object-[74%_55%] md:object-center"
                            }
                          ) : /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-full w-full bg-gradient-to-br from-surface-elevated to-canvas-subtle" }) }),
                          /* @__PURE__ */ jsxRuntime.jsx(
                            "div",
                            {
                              "aria-hidden": "true",
                              className: "pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/86 via-black/44 to-black/34 transition-opacity duration-300 group-hover:from-black/90"
                            }
                          ),
                          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative z-20 flex w-full items-center justify-between p-5 font-mono text-xs font-medium text-white/95", children: [
                            /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.codeLabel ?? "" }),
                            item.countLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "tabular-nums", children: item.countLabel })
                          ] }),
                          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative z-20 p-5", children: [
                            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                              /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "break-keep font-serif text-xl font-semibold text-white", children: item.title }),
                              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-4 w-4 text-white/90 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" })
                            ] }),
                            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/88", children: item.subtitle })
                          ] })
                        ]
                      },
                      item.id
                    );
                  })
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(
                "button",
                {
                  ref: nextBtnRef,
                  type: "button",
                  onClick: () => scrollByAmount("next"),
                  disabled: !scrollState.canNext,
                  "aria-label": nextAriaLabel,
                  className: "hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-rim bg-surface/92 text-ink shadow-elevation backdrop-blur-xl transition-[transform,border-color,background-color,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 hover:border-accent hover:bg-surface-elevated active:scale-95 disabled:pointer-events-none disabled:opacity-30 sm:inline-flex sm:h-11 sm:w-11",
                  children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronRight, { className: "h-4 w-4 sm:h-5 sm:w-5" })
                }
              )
            ]
          }
        )
      ]
    }
  );
}

exports.PortalWindowCarousel = PortalWindowCarousel;
//# sourceMappingURL=chunk-7Q56E2VW.cjs.map
