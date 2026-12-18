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
var WARM_OPPOSITE_THEME_EVENT = "nb-warm-opposite-theme";
function OptimizedSystemDualLayer({
  dayAsset,
  nightAsset,
  activeTheme,
  sizes = "100vw",
  priority = false,
  enableParallaxGpu = true,
  focalClassName = "object-center",
  imgClassName,
  className = "",
  dayAlt = "",
  nightAlt = "",
  onIdleOppositeDecode,
  onAssetError
}) {
  const containerRef = react.useRef(null);
  const [hydrateOpposite, setHydrateOpposite] = react.useState(false);
  const [inViewport, setInViewport] = react.useState(priority);
  react.useEffect(() => {
    const inactiveAsset = activeTheme === "dark" ? dayAsset : nightAsset;
    const triggerOpposite = () => {
      if (inactiveAsset?.src && onIdleOppositeDecode) {
        onIdleOppositeDecode(inactiveAsset.src);
      }
      setHydrateOpposite(true);
    };
    const handleWarmEvent = () => {
      triggerOpposite();
    };
    window.addEventListener(WARM_OPPOSITE_THEME_EVENT, handleWarmEvent);
    const win = window;
    if (typeof win.requestIdleCallback === "function") {
      const idleId = win.requestIdleCallback(triggerOpposite, {
        timeout: 2200
      });
      return () => {
        window.removeEventListener(WARM_OPPOSITE_THEME_EVENT, handleWarmEvent);
        if (typeof win.cancelIdleCallback === "function") {
          win.cancelIdleCallback(idleId);
        }
      };
    }
    const timer = window.setTimeout(triggerOpposite, 900);
    return () => {
      window.removeEventListener(WARM_OPPOSITE_THEME_EVENT, handleWarmEvent);
      window.clearTimeout(timer);
    };
  }, [activeTheme, dayAsset, nightAsset, onIdleOppositeDecode]);
  react.useEffect(() => {
    if (!enableParallaxGpu || !containerRef.current || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) {
          setInViewport(entry.isIntersecting);
        }
      },
      { rootMargin: "120px 0px" }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [enableParallaxGpu]);
  const showDayNow = Boolean(
    dayAsset && (activeTheme === "light" || !nightAsset)
  );
  const showNightNow = Boolean(
    nightAsset && (activeTheme === "dark" || !dayAsset)
  );
  const shouldMountDay = Boolean(dayAsset && (showDayNow || hydrateOpposite));
  const shouldMountNight = Boolean(
    nightAsset && (showNightNow || hydrateOpposite)
  );
  const activeBlur = activeTheme === "dark" ? nightAsset?.blurDataURL ?? dayAsset?.blurDataURL : dayAsset?.blurDataURL ?? nightAsset?.blurDataURL;
  const resolvedImgClass = imgClassName || `h-full w-full object-cover ${focalClassName}`;
  const renderVariantPicture = (asset, isActive, altText, fallbackBrightnessClass) => {
    const isLcpActive = priority && isActive;
    const resolvedFetchPriority = isLcpActive ? "high" : !isActive ? "low" : void 0;
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "picture",
      {
        className: `pointer-events-none absolute inset-0 block h-full w-full transition-opacity duration-500 ease-out ${isActive ? "opacity-100" : "opacity-0"}`,
        children: [
          asset.avifSrcSet ? /* @__PURE__ */ jsxRuntime.jsx("source", { type: "image/avif", srcSet: asset.avifSrcSet, sizes }) : null,
          asset.webpSrcSet ? /* @__PURE__ */ jsxRuntime.jsx("source", { type: "image/webp", srcSet: asset.webpSrcSet, sizes }) : null,
          /* @__PURE__ */ jsxRuntime.jsx(
            "img",
            {
              src: asset.src,
              alt: altText,
              draggable: false,
              loading: isLcpActive ? "eager" : "lazy",
              fetchPriority: resolvedFetchPriority,
              decoding: isActive ? "sync" : "async",
              referrerPolicy: "no-referrer",
              onError: () => onAssetError?.(asset.src),
              className: `${resolvedImgClass} ${fallbackBrightnessClass}`
            }
          )
        ]
      }
    );
  };
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      ref: containerRef,
      style: {
        willChange: enableParallaxGpu && inViewport ? "transform" : "auto",
        backgroundImage: activeBlur ? `url(${activeBlur})` : void 0,
        backgroundSize: activeBlur ? "cover" : void 0,
        backgroundPosition: activeBlur ? "center" : void 0
      },
      className: `relative h-full w-full select-none ${className}`,
      children: [
        shouldMountDay && dayAsset && renderVariantPicture(
          dayAsset,
          showDayNow,
          dayAlt,
          activeTheme === "dark" && !nightAsset ? "brightness-75 contrast-105" : ""
        ),
        shouldMountNight && nightAsset && renderVariantPicture(
          nightAsset,
          showNightNow,
          nightAlt,
          activeTheme === "light" && !dayAsset ? "brightness-110" : ""
        )
      ]
    }
  );
}
function PortalWindowCarousel({
  kicker,
  heading,
  items,
  activeTheme = "light",
  prevAriaLabel = "Scroll slides left",
  nextAriaLabel = "Scroll slides right",
  onHoverHref,
  renderBackdrop,
  className = ""
}) {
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
                  className: "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-rim bg-surface/92 text-ink shadow-elevation backdrop-blur-xl transition-all hover:scale-105 hover:border-accent hover:bg-surface-elevated active:scale-95 disabled:pointer-events-none disabled:opacity-30 sm:h-11 sm:w-11",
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
                      AppLink_default,
                      {
                        href: item.href,
                        onHoverHref,
                        "aria-label": `${item.title} (${idx + 1} / ${items.length})`,
                        "data-category": item.categoryTone,
                        onPointerMove: handleCardPointerMove,
                        onPointerLeave: handleCardPointerLeave,
                        className: "group relative flex h-64 w-[16.5rem] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/50 text-left shadow-none transition-colors duration-200 hover:border-category/70 sm:w-[18.25rem]",
                        children: [
                          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "nb-portal-parallax pointer-events-none absolute inset-0 z-0", children: renderBackdrop ? renderBackdrop(item) : resolvedDay || resolvedNight ? /* @__PURE__ */ jsxRuntime.jsx(
                            OptimizedSystemDualLayer,
                            {
                              dayAsset: resolvedDay,
                              nightAsset: resolvedNight,
                              activeTheme,
                              sizes: "320px",
                              focalClassName: "object-[74%_55%] md:object-center"
                            }
                          ) : /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-full w-full bg-gradient-to-br from-surface-elevated to-canvas-subtle" }) }),
                          /* @__PURE__ */ jsxRuntime.jsx(
                            "div",
                            {
                              "aria-hidden": "true",
                              className: "pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/86 via-black/44 to-black/34 transition-opacity duration-300 group-hover:from-black/90"
                            }
                          ),
                          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative z-20 flex w-full items-center justify-between p-5 font-mono text-[11px] font-medium text-white/95", children: [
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
                  className: "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-rim bg-surface/92 text-ink shadow-elevation backdrop-blur-xl transition-all hover:scale-105 hover:border-accent hover:bg-surface-elevated active:scale-95 disabled:pointer-events-none disabled:opacity-30 sm:h-11 sm:w-11",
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
//# sourceMappingURL=PortalWindowCarousel.cjs.map
//# sourceMappingURL=PortalWindowCarousel.cjs.map