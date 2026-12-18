"use client";
'use strict';

var lucideReact = require('lucide-react');
var react = require('react');
var jsxRuntime = require('react/jsx-runtime');
var NextLink = require('next/link');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var NextLink__default = /*#__PURE__*/_interopDefault(NextLink);

var DesignSystemThemeContext = react.createContext(null);
function useDesignSystemTheme() {
  const ctx = react.useContext(DesignSystemThemeContext);
  if (!ctx) {
    return {
      theme: "light",
      setTheme: () => {
      },
      toggleTheme: () => {
      },
      skin: "blog",
      setSkin: () => {
      }
    };
  }
  return ctx;
}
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
var PORTAL_DAY_GRADIENTS = {
  daily: "bg-gradient-to-br from-[#EAEFE6] via-[#DCE4D5] to-[#B8C6AE]",
  travel: "bg-gradient-to-br from-[#F5E6DE] via-[#EAD0C2] to-[#CFA38E]",
  learning: "bg-gradient-to-br from-[#F4EBDC] via-[#E8D7B9] to-[#CCAFA0]",
  tech: "bg-gradient-to-br from-[#E6EAF2] via-[#D3DBE9] to-[#AEBCD4]",
  making: "bg-gradient-to-br from-[#F3E7E0] via-[#E4CEC0] to-[#C6A08B]",
  culture: "bg-gradient-to-br from-[#EFE6EC] via-[#DFCEDB] to-[#BDA2B6]",
  neutral: "bg-gradient-to-br from-canvas-subtle via-surface-elevated to-accent-soft"
};
var PORTAL_NIGHT_GRADIENTS = {
  daily: "bg-gradient-to-br from-[#0F1715] via-[#182621] to-[#243830]",
  travel: "bg-gradient-to-br from-[#191316] via-[#2A1D21] to-[#3F292B]",
  learning: "bg-gradient-to-br from-[#181512] via-[#29221A] to-[#3B3022]",
  tech: "bg-gradient-to-br from-[#0D1320] via-[#162136] to-[#233454]",
  making: "bg-gradient-to-br from-[#1A1311] via-[#2C1E1A] to-[#422C24]",
  culture: "bg-gradient-to-br from-[#161119] via-[#261C2B] to-[#392940]",
  neutral: "bg-gradient-to-br from-canvas via-canvas-subtle to-surface-elevated"
};
var THUMB_DAY_GRADIENTS = {
  daily: "bg-gradient-to-tr from-[#E3EBE0] via-[#F4F6F1] to-[#CBD8C3]",
  travel: "bg-gradient-to-tr from-[#EFE0D6] via-[#FAF2EC] to-[#D7B39E]",
  learning: "bg-gradient-to-tr from-[#EFE5D2] via-[#FAF5EA] to-[#D6C09D]",
  tech: "bg-gradient-to-tr from-[#DFE5F0] via-[#F1F4F9] to-[#B7C5DC]",
  making: "bg-gradient-to-tr from-[#EFE2D9] via-[#FAF2ED] to-[#CFA993]",
  culture: "bg-gradient-to-tr from-[#EAE0E8] via-[#F7F1F6] to-[#C4A8BE]",
  neutral: "bg-gradient-to-tr from-canvas-subtle via-surface to-surface-elevated"
};
var THUMB_NIGHT_GRADIENTS = {
  daily: "bg-gradient-to-tr from-[#111B18] via-[#1A2924] to-[#293E36]",
  travel: "bg-gradient-to-tr from-[#1B1416] via-[#2B1F22] to-[#463031]",
  learning: "bg-gradient-to-tr from-[#1A1713] via-[#2A231B] to-[#413526]",
  tech: "bg-gradient-to-tr from-[#0E1524] via-[#18243C] to-[#283B60]",
  making: "bg-gradient-to-tr from-[#1C1412] via-[#2E201C] to-[#483128]",
  culture: "bg-gradient-to-tr from-[#18121B] via-[#281E2E] to-[#3E2D47]",
  neutral: "bg-gradient-to-tr from-canvas via-surface to-surface-elevated"
};
var DEFAULT_THUMBNAIL_SIZES = "(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 360px";
function DualLightingStagePlane({
  dayVariant,
  nightVariant,
  daySrc,
  nightSrc,
  dayAlt = "Daylight spatial layer",
  nightAlt = "Midnight spatial layer",
  theme: propTheme,
  placeholderVariant = "portal",
  categoryTone = "neutral",
  placeholderLabel,
  sizes,
  lcpPriority = false,
  enableParallaxGpu,
  onIdleOppositeDecode,
  className = "",
  imgClassName = "h-full w-full object-cover"
}) {
  const ctxTheme = useDesignSystemTheme().theme;
  const activeTheme = propTheme ?? ctxTheme;
  const isDark = activeTheme === "dark";
  const [failedUrls, setFailedUrls] = react.useState({});
  const resolvedDayAsset = react.useMemo(() => {
    if (dayVariant && dayVariant.src && !failedUrls[dayVariant.src]) {
      return dayVariant;
    }
    if (daySrc && !failedUrls[daySrc]) {
      return { src: daySrc };
    }
    return void 0;
  }, [dayVariant, daySrc, failedUrls]);
  const resolvedNightAsset = react.useMemo(() => {
    if (nightVariant && nightVariant.src && !failedUrls[nightVariant.src]) {
      return nightVariant;
    }
    if (nightSrc && !failedUrls[nightSrc]) {
      return { src: nightSrc };
    }
    return void 0;
  }, [nightVariant, nightSrc, failedUrls]);
  if (resolvedDayAsset || resolvedNightAsset) {
    const resolvedSizes = sizes ?? (placeholderVariant === "thumbnail" ? DEFAULT_THUMBNAIL_SIZES : "100vw");
    const resolvedGpu = enableParallaxGpu ?? placeholderVariant !== "thumbnail";
    return /* @__PURE__ */ jsxRuntime.jsx(
      OptimizedSystemDualLayer,
      {
        dayAsset: resolvedDayAsset,
        nightAsset: resolvedNightAsset,
        activeTheme,
        sizes: resolvedSizes,
        priority: lcpPriority,
        enableParallaxGpu: resolvedGpu,
        imgClassName,
        className,
        dayAlt,
        nightAlt,
        onIdleOppositeDecode,
        onAssetError: (failedSrc) => setFailedUrls(
          (prev) => prev[failedSrc] ? prev : { ...prev, [failedSrc]: true }
        )
      }
    );
  }
  if (placeholderVariant === "thumbnail") {
    return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: `relative h-full w-full overflow-hidden ${className}`, children: [
      /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          className: `absolute inset-0 ${THUMB_DAY_GRADIENTS[categoryTone]} transition-opacity duration-700 ease-out ${isDark ? "opacity-0" : "opacity-100"}`,
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute -top-8 right-4 h-36 w-36 rounded-full bg-white/75 blur-2xl" }),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-2 left-6 h-28 w-40 rounded-full bg-black/[0.06] blur-2xl" })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          className: `absolute inset-0 ${THUMB_NIGHT_GRADIENTS[categoryTone]} transition-opacity duration-700 ease-out ${isDark ? "opacity-100" : "opacity-0"}`,
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute -top-8 right-4 h-36 w-36 rounded-full bg-accent/25 blur-2xl" }),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-2 left-6 h-28 w-40 rounded-full bg-black/40 blur-2xl" })
          ]
        }
      ),
      placeholderLabel && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute inset-x-4 bottom-3 flex items-center font-mono text-[10px] text-ink-muted/75", children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: placeholderLabel }) })
    ] });
  }
  if (placeholderVariant === "hero-horizon") {
    return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: `relative h-full w-full overflow-hidden ${className}`, children: [
      /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          className: `absolute inset-0 bg-gradient-to-br from-canvas via-canvas-subtle to-surface-elevated transition-opacity duration-700 ease-out ${isDark ? "opacity-0" : "opacity-100"}`,
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute -top-24 right-[12%] h-[34rem] w-[34rem] rounded-full bg-surface/85 blur-3xl" }),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute top-[28%] right-[20%] h-[26rem] w-[38rem] rounded-full bg-accent/20 blur-3xl" }),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-[-10%] left-[15%] h-[24rem] w-[44rem] rounded-full bg-accent/15 blur-3xl" })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          className: `absolute inset-0 bg-gradient-to-b from-canvas via-canvas-subtle to-surface-elevated transition-opacity duration-700 ease-out ${isDark ? "opacity-100" : "opacity-0"}`,
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute -top-16 right-[16%] h-[30rem] w-[30rem] rounded-full bg-accent/22 blur-3xl" }),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute top-[32%] right-[18%] h-[22rem] w-[34rem] rounded-full bg-accent/16 blur-3xl" }),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-[-8%] left-[10%] h-[22rem] w-[42rem] rounded-full bg-canvas/85 blur-3xl" })
          ]
        }
      )
    ] });
  }
  if (placeholderVariant === "hero-window") {
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: `pointer-events-none relative h-full w-full overflow-hidden ${className}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: `absolute inset-0 transition-opacity duration-700 ease-out ${isDark ? "opacity-0" : "opacity-100"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute inset-y-0 left-0 w-[46%] bg-gradient-to-r from-canvas/95 via-canvas-subtle/82 to-transparent backdrop-blur-[2px]" }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-canvas-subtle/75 to-transparent" }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-canvas-subtle/80 to-transparent" }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute top-[11%] bottom-[13%] right-[7%] left-[44%] rounded-3xl border border-rim" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: `absolute inset-0 transition-opacity duration-700 ease-out ${isDark ? "opacity-100" : "opacity-0"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute inset-y-0 left-0 w-[46%] bg-gradient-to-r from-canvas/95 via-canvas-subtle/85 to-transparent backdrop-blur-[2px]" }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-canvas/85 to-transparent" }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-canvas/90 to-transparent" }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute top-[11%] bottom-[13%] right-[7%] left-[44%] rounded-3xl border border-rim" })
              ]
            }
          )
        ]
      }
    );
  }
  if (placeholderVariant === "hero-bokeh") {
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: `pointer-events-none relative h-full w-full overflow-hidden ${className}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: `absolute inset-0 transition-opacity duration-700 ease-out ${isDark ? "opacity-0" : "opacity-100"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute -top-12 right-[6%] h-72 w-72 rounded-full bg-accent/20 blur-3xl" }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-[8%] right-[4%] h-64 w-64 rounded-full bg-accent/15 blur-3xl" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: `absolute inset-0 transition-opacity duration-700 ease-out ${isDark ? "opacity-100" : "opacity-0"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute -top-12 right-[6%] h-72 w-72 rounded-full bg-accent/20 blur-3xl" }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-[8%] right-[4%] h-64 w-64 rounded-full bg-accent/15 blur-3xl" })
              ]
            }
          )
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: `relative h-full w-full overflow-hidden ${className}`, children: [
    /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: `absolute inset-0 ${PORTAL_DAY_GRADIENTS[categoryTone]} transition-opacity duration-700 ease-out ${isDark ? "opacity-0" : "opacity-100"}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute -top-10 right-6 h-40 w-40 rounded-full bg-white/50 blur-2xl" }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-0 left-6 h-32 w-48 rounded-full bg-black/5 blur-2xl" })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: `absolute inset-0 ${PORTAL_NIGHT_GRADIENTS[categoryTone]} transition-opacity duration-700 ease-out ${isDark ? "opacity-100" : "opacity-0"}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute -top-10 right-6 h-40 w-40 rounded-full bg-accent/22 blur-2xl" }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-0 left-6 h-32 w-48 rounded-full bg-black/35 blur-2xl" })
        ]
      }
    )
  ] });
}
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
function UnifiedArchiveCard({
  href,
  title,
  excerpt,
  layout = "grid",
  categoryTone = "neutral",
  kickerLabel,
  codeLabel,
  dateLabel,
  durationLabel,
  seriesLabel,
  dayThumbVariant,
  nightThumbVariant,
  dayThumbSrc,
  nightThumbSrc,
  dayThumbAlt,
  nightThumbAlt,
  placeholderLabel,
  theme,
  thumbnailOverlay,
  microSubtitle,
  secondaryLink,
  readLabel = "Read",
  onBeforeNavigate,
  onHoverHref
}) {
  if (layout === "list") {
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "article",
      {
        "data-category": categoryTone === "neutral" ? void 0 : categoryTone,
        className: "nb-cv-auto group relative flex flex-col gap-4 rounded-2xl border border-rim bg-canvas-subtle/50 p-4 shadow-none transition-colors hover:border-category/50 hover:bg-surface-elevated/85 sm:flex-row sm:items-center sm:gap-6 sm:p-5",
        children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl border border-rim bg-canvas-subtle sm:w-48 md:w-56", children: [
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]", children: /* @__PURE__ */ jsxRuntime.jsx(
              DualLightingStagePlane,
              {
                dayVariant: dayThumbVariant,
                nightVariant: nightThumbVariant,
                daySrc: dayThumbSrc,
                nightSrc: nightThumbSrc,
                dayAlt: dayThumbAlt || title,
                nightAlt: nightThumbAlt || title,
                theme,
                sizes: "(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 360px",
                placeholderVariant: "thumbnail",
                categoryTone,
                placeholderLabel
              }
            ) }),
            thumbnailOverlay && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute top-2.5 left-2.5 z-10", children: thumbnailOverlay })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs text-ink-muted", children: [
              kickerLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-semibold text-category", children: kickerLabel }),
              kickerLabel && codeLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
              codeLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono tabular-nums", children: codeLabel }),
              dateLabel && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "tabular-nums", children: dateLabel })
              ] }),
              durationLabel && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: durationLabel })
              ] }),
              seriesLabel && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-category", children: seriesLabel })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-1.5 break-keep font-serif text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-category sm:text-xl", children: /* @__PURE__ */ jsxRuntime.jsx(
              AppLink_default,
              {
                href,
                onClick: onBeforeNavigate,
                onHoverHref,
                className: "after:absolute after:inset-0 after:z-10",
                children: title
              }
            ) }),
            microSubtitle && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-1.5 text-xs text-ink-secondary", children: microSubtitle }),
            secondaryLink && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-1.5", children: secondaryLink.external ? /* @__PURE__ */ jsxRuntime.jsxs(
              "a",
              {
                href: secondaryLink.href,
                target: "_blank",
                rel: "noopener noreferrer",
                className: "relative z-20 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-category transition-colors hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: secondaryLink.label })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntime.jsxs(
              AppLink_default,
              {
                href: secondaryLink.href,
                onHoverHref,
                className: "relative z-20 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-category transition-colors hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: secondaryLink.label })
                ]
              }
            ) }),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2 line-clamp-2 text-sm leading-relaxed text-ink-secondary", children: excerpt })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "hidden shrink-0 items-center gap-1 font-mono text-xs font-medium text-category md:inline-flex", children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: readLabel }),
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3.5 w-3.5 transition-transform group-hover:translate-x-1" })
          ] })
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "article",
    {
      "data-category": categoryTone === "neutral" ? void 0 : categoryTone,
      className: "nb-cv-auto group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/50 shadow-none transition-colors duration-200 hover:border-category/50 hover:bg-surface-elevated/80",
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative aspect-[16/10] w-full overflow-hidden border-b border-rim bg-canvas-subtle", children: [
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]", children: /* @__PURE__ */ jsxRuntime.jsx(
              DualLightingStagePlane,
              {
                dayVariant: dayThumbVariant,
                nightVariant: nightThumbVariant,
                daySrc: dayThumbSrc,
                nightSrc: nightThumbSrc,
                dayAlt: dayThumbAlt || title,
                nightAlt: nightThumbAlt || title,
                theme,
                sizes: "(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 360px",
                placeholderVariant: "thumbnail",
                categoryTone,
                placeholderLabel
              }
            ) }),
            thumbnailOverlay && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute top-3 left-3 z-10", children: thumbnailOverlay })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-5 sm:p-6", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs text-ink-muted", children: [
              kickerLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-semibold text-category", children: kickerLabel }),
              kickerLabel && codeLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
              codeLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono tabular-nums", children: codeLabel }),
              seriesLabel && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-category", children: seriesLabel })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-2.5 break-keep font-serif text-xl font-semibold leading-snug text-ink transition-colors group-hover:text-category", children: /* @__PURE__ */ jsxRuntime.jsx(
              AppLink_default,
              {
                href,
                onClick: onBeforeNavigate,
                onHoverHref,
                className: "after:absolute after:inset-0 after:z-10",
                children: title
              }
            ) }),
            microSubtitle && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-2 text-xs text-ink-secondary", children: microSubtitle }),
            secondaryLink && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-2", children: secondaryLink.external ? /* @__PURE__ */ jsxRuntime.jsxs(
              "a",
              {
                href: secondaryLink.href,
                target: "_blank",
                rel: "noopener noreferrer",
                className: "relative z-20 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-category transition-colors hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: secondaryLink.label })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntime.jsxs(
              AppLink_default,
              {
                href: secondaryLink.href,
                onHoverHref,
                className: "relative z-20 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-category transition-colors hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: secondaryLink.label })
                ]
              }
            ) }),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2.5 line-clamp-2 text-sm leading-relaxed text-ink-secondary", children: excerpt })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between border-t border-rim px-5 py-3.5 text-xs text-ink-muted sm:px-6", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
            dateLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "tabular-nums", children: dateLabel }),
            dateLabel && durationLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
            durationLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { children: durationLabel })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1 font-mono font-medium text-category", children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: readLabel }),
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3.5 w-3.5 transition-transform group-hover:translate-x-1" })
          ] })
        ] })
      ]
    }
  );
}

exports.UnifiedArchiveCard = UnifiedArchiveCard;
//# sourceMappingURL=UnifiedArchiveCard.cjs.map
//# sourceMappingURL=UnifiedArchiveCard.cjs.map