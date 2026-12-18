"use client";
'use strict';

var React4 = require('react');
var jsxRuntime = require('react/jsx-runtime');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var React4__default = /*#__PURE__*/_interopDefault(React4);

var DesignSystemThemeContext = React4.createContext(null);
function useDesignSystemTheme() {
  const ctx = React4.useContext(DesignSystemThemeContext);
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
  const containerRef = React4.useRef(null);
  const [hydrateOpposite, setHydrateOpposite] = React4.useState(false);
  const [inViewport, setInViewport] = React4.useState(priority);
  React4.useEffect(() => {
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
  React4.useEffect(() => {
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
  const [failedUrls, setFailedUrls] = React4.useState({});
  const resolvedDayAsset = React4.useMemo(() => {
    if (dayVariant && dayVariant.src && !failedUrls[dayVariant.src]) {
      return dayVariant;
    }
    if (daySrc && !failedUrls[daySrc]) {
      return { src: daySrc };
    }
    return void 0;
  }, [dayVariant, daySrc, failedUrls]);
  const resolvedNightAsset = React4.useMemo(() => {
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
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function useNanoParallax(trackRef, stageRef) {
  React4.useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;
    const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const rawQaProgress = searchParams?.get("p");
    const qaLockedProgress = rawQaProgress !== null && rawQaProgress !== "" && Number.isFinite(Number(rawQaProgress)) ? clamp(Number(rawQaProgress), 0, 1) : null;
    const qaScreenshotMode = searchParams?.get("screenshot") === "1";
    const qaReducedMotion = searchParams?.get("reducedMotion") === "1";
    const reducedMotionMql = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    const finePointerMql = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    );
    let prefersReducedMotion = reducedMotionMql.matches || qaReducedMotion;
    let hasFinePointer = finePointerMql.matches;
    let isInViewport = true;
    let targetP = qaLockedProgress ?? 0;
    let currentP = targetP;
    let targetMx = 0;
    let targetMy = 0;
    let currentMx = 0;
    let currentMy = 0;
    let rafId = null;
    if (qaLockedProgress !== null) {
      stage.dataset.qaLockedProgress = qaLockedProgress.toFixed(4);
    } else {
      delete stage.dataset.qaLockedProgress;
    }
    const computeScrollTarget = () => {
      if (qaLockedProgress !== null) {
        targetP = qaLockedProgress;
        return;
      }
      const rect = track.getBoundingClientRect();
      const travel = rect.height > window.innerHeight ? rect.height - window.innerHeight : Math.max(1, rect.height);
      targetP = clamp(-rect.top / travel, 0, 1);
    };
    const writeVariables = (p, mx, my) => {
      stage.style.setProperty("--p", p.toFixed(4));
      stage.style.setProperty("--mx", mx.toFixed(4));
      stage.style.setProperty("--my", my.toFixed(4));
    };
    const stopRaf = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    const tick = () => {
      if (!isInViewport) {
        rafId = null;
        return;
      }
      if (prefersReducedMotion || qaScreenshotMode || qaLockedProgress !== null) {
        currentP = targetP;
        currentMx = 0;
        currentMy = 0;
        writeVariables(currentP, 0, 0);
        rafId = null;
        return;
      }
      currentP += (targetP - currentP) * 0.14;
      currentMx += (targetMx - currentMx) * 0.085;
      currentMy += (targetMy - currentMy) * 0.085;
      writeVariables(currentP, currentMx, currentMy);
      const stillMoving = Math.abs(targetP - currentP) > 4e-4 || Math.abs(targetMx - currentMx) > 6e-4 || Math.abs(targetMy - currentMy) > 6e-4;
      if (stillMoving) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        writeVariables(targetP, targetMx, targetMy);
        rafId = null;
      }
    };
    const scheduleTick = () => {
      if (!isInViewport) return;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    const onScrollOrResize = () => {
      if (!isInViewport) return;
      computeScrollTarget();
      scheduleTick();
    };
    const onPointerMove = (e) => {
      if (!isInViewport || prefersReducedMotion || !hasFinePointer) return;
      if (e.pointerType && e.pointerType !== "mouse") return;
      const nx = e.clientX / Math.max(1, window.innerWidth) * 2 - 1;
      const ny = e.clientY / Math.max(1, window.innerHeight) * 2 - 1;
      targetMx = clamp(nx, -1, 1);
      targetMy = clamp(ny, -1, 1);
      scheduleTick();
    };
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInViewport = entry.isIntersecting;
        if (isInViewport) {
          computeScrollTarget();
          scheduleTick();
        } else {
          stopRaf();
        }
      },
      { rootMargin: "120px 0px 120px 0px" }
    ) : null;
    observer?.observe(track);
    let pointerListening = false;
    const syncPointerListener = () => {
      const shouldListen = hasFinePointer && !prefersReducedMotion;
      if (shouldListen && !pointerListening) {
        window.addEventListener("pointermove", onPointerMove, {
          passive: true
        });
        pointerListening = true;
      } else if (!shouldListen && pointerListening) {
        window.removeEventListener("pointermove", onPointerMove);
        pointerListening = false;
      }
    };
    const onMediaChange = () => {
      prefersReducedMotion = reducedMotionMql.matches;
      hasFinePointer = finePointerMql.matches;
      syncPointerListener();
      if (!hasFinePointer || prefersReducedMotion) {
        targetMx = 0;
        targetMy = 0;
        currentMx = 0;
        currentMy = 0;
        writeVariables(currentP, 0, 0);
      }
    };
    reducedMotionMql.addEventListener?.("change", onMediaChange);
    finePointerMql.addEventListener?.("change", onMediaChange);
    computeScrollTarget();
    currentP = targetP;
    writeVariables(currentP, 0, 0);
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    syncPointerListener();
    return () => {
      observer?.disconnect();
      reducedMotionMql.removeEventListener?.("change", onMediaChange);
      finePointerMql.removeEventListener?.("change", onMediaChange);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      if (pointerListening) {
        window.removeEventListener("pointermove", onPointerMove);
      }
      stopRaf();
    };
  }, [trackRef, stageRef]);
}
var DEFAULT_FOCAL_CLASS = "h-full w-full object-cover object-[74%_55%] md:object-[60%_center] lg:object-center";
function WindowParallaxHero({
  planes,
  theme,
  kicker,
  title,
  description,
  metaItems,
  actions,
  scrollCueText,
  scrollCueSubtext,
  framing = "viewport",
  titleLayer = "foreground-card",
  lcpPriority = true,
  onIdleOppositeDecode,
  trackHeightClass = "h-[135svh] md:h-[165svh] lg:h-[185vh]",
  containedPreview = false,
  manualProgress = null
}) {
  const trackRef = React4.useRef(null);
  const stageRef = React4.useRef(null);
  const [inViewport, setInViewport] = React4.useState(true);
  useNanoParallax(trackRef, stageRef);
  React4.useEffect(() => {
    if (typeof manualProgress !== "number" || !stageRef.current) return;
    stageRef.current.style.setProperty(
      "--p",
      Math.min(1, Math.max(0, manualProgress)).toFixed(4)
    );
  }, [manualProgress]);
  React4.useEffect(() => {
    const node = trackRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) {
          setInViewport(entry.isIntersecting);
        }
      },
      { rootMargin: "120px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const outerClass = containedPreview ? "relative h-[460px] sm:h-[520px] w-full overflow-hidden rounded-2xl border border-rim" : `relative w-full ${trackHeightClass}`;
  const innerClass = containedPreview ? "relative h-full w-full overflow-hidden" : "sticky top-0 h-[100svh] w-full overflow-hidden";
  const gpuWillChange = inViewport ? "transform" : "auto";
  const panelWillChange = inViewport ? "transform, opacity" : "auto";
  const isOverscan16x9 = framing === "overscan-16x9";
  const isZSandwiched = titleLayer === "z-sandwiched";
  const planeStack = /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        style: { willChange: gpuWillChange },
        className: "nb-parallax-layer nb-hero-plane-0 pointer-events-none absolute inset-0 z-0",
        children: /* @__PURE__ */ jsxRuntime.jsx(
          DualLightingStagePlane,
          {
            dayVariant: planes?.horizon?.dayVariant,
            nightVariant: planes?.horizon?.nightVariant,
            daySrc: planes?.horizon?.daySrc,
            nightSrc: planes?.horizon?.nightSrc,
            dayAlt: planes?.horizon?.dayAlt,
            nightAlt: planes?.horizon?.nightAlt,
            theme,
            sizes: "100vw",
            lcpPriority,
            enableParallaxGpu: inViewport,
            onIdleOppositeDecode,
            placeholderVariant: "hero-horizon",
            imgClassName: isOverscan16x9 ? "h-full w-full object-cover" : DEFAULT_FOCAL_CLASS
          }
        )
      }
    ),
    isZSandwiched && /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        style: { willChange: panelWillChange },
        className: "nb-parallax-layer nb-hero-editorial-panel pointer-events-none absolute inset-0 z-[5] flex flex-col items-center justify-center px-6 text-center",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "h1",
            {
              style: { textShadow: "0 2px 24px rgba(0,0,0,0.45)" },
              className: "max-w-4xl break-keep font-serif text-[clamp(2.25rem,min(6.4vw,10dvh),5.25rem)] font-semibold leading-[1.08] tracking-tight text-white [text-wrap:balance]",
              children: title
            }
          ),
          description && /* @__PURE__ */ jsxRuntime.jsx(
            "p",
            {
              style: { textShadow: "0 1px 14px rgba(0,0,0,0.55)" },
              className: "mt-4 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base",
              children: description
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        style: { willChange: gpuWillChange },
        className: "nb-parallax-layer nb-hero-plane-1 pointer-events-none absolute inset-0 z-10",
        children: /* @__PURE__ */ jsxRuntime.jsx(
          DualLightingStagePlane,
          {
            dayVariant: planes?.midplane?.dayVariant,
            nightVariant: planes?.midplane?.nightVariant,
            daySrc: planes?.midplane?.daySrc,
            nightSrc: planes?.midplane?.nightSrc,
            dayAlt: planes?.midplane?.dayAlt,
            nightAlt: planes?.midplane?.nightAlt,
            theme,
            sizes: "100vw",
            lcpPriority,
            enableParallaxGpu: inViewport,
            onIdleOppositeDecode,
            placeholderVariant: "hero-window",
            imgClassName: isOverscan16x9 ? "h-full w-full object-cover" : DEFAULT_FOCAL_CLASS
          }
        )
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        style: { willChange: gpuWillChange },
        className: "nb-parallax-layer nb-hero-plane-2 pointer-events-none absolute inset-0 z-20",
        children: /* @__PURE__ */ jsxRuntime.jsx(
          DualLightingStagePlane,
          {
            dayVariant: planes?.foreground?.dayVariant,
            nightVariant: planes?.foreground?.nightVariant,
            daySrc: planes?.foreground?.daySrc,
            nightSrc: planes?.foreground?.nightSrc,
            dayAlt: planes?.foreground?.dayAlt,
            nightAlt: planes?.foreground?.nightAlt,
            theme,
            sizes: "100vw",
            lcpPriority: false,
            enableParallaxGpu: inViewport,
            onIdleOppositeDecode,
            placeholderVariant: "hero-bokeh",
            imgClassName: isOverscan16x9 ? "h-full w-full object-cover" : DEFAULT_FOCAL_CLASS
          }
        )
      }
    )
  ] });
  return /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      ref: trackRef,
      "data-ds-parallax-stage": "true",
      "data-ds-hero-track": containedPreview ? void 0 : "true",
      "data-ds-hero-framing": framing,
      className: outerClass,
      children: /* @__PURE__ */ jsxRuntime.jsxs("div", { ref: stageRef, className: innerClass, children: [
        isOverscan16x9 ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute top-1/2 left-1/2 aspect-video min-h-[108%] min-w-[108%] -translate-x-1/2 -translate-y-1/2", children: planeStack }) : planeStack,
        !isZSandwiched && /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            "aria-hidden": "true",
            className: "pointer-events-none absolute inset-0 z-20 max-md:bg-gradient-to-t max-md:from-canvas max-md:via-canvas/78 max-md:to-canvas/10 md:bg-gradient-to-r md:from-canvas/62 md:via-canvas/20 md:to-transparent"
          }
        ),
        !isZSandwiched ? /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: `relative z-30 mx-auto flex h-full w-full max-w-6xl items-end px-4 ${containedPreview ? "py-6 sm:px-6 md:items-center" : "pt-20 pb-16 sm:px-6 md:items-center md:pt-14 md:pb-0"}`,
            children: /* @__PURE__ */ jsxRuntime.jsxs(
              "div",
              {
                style: { willChange: panelWillChange },
                className: "nb-parallax-layer nb-hero-editorial-panel w-full max-w-xl rounded-2xl border border-rim bg-surface/84 p-5 shadow-elevation backdrop-blur-xl sm:p-8 lg:p-10",
                children: [
                  kicker && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-[11px] font-medium tracking-wider text-accent", children: kicker }),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "h1",
                    {
                      className: `${kicker ? "mt-3 sm:mt-3.5" : ""} break-keep font-serif text-[clamp(1.65rem,min(3.6vw,5.2dvh),2.5rem)] font-semibold leading-[1.28] tracking-tight text-ink [text-wrap:balance]`,
                      children: title
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-3.5 text-sm leading-[1.75] text-ink-secondary sm:mt-4 sm:text-[15px]", children: description }),
                  metaItems && metaItems.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted sm:mt-4", children: metaItems.map((item, idx) => /* @__PURE__ */ jsxRuntime.jsxs(React4__default.default.Fragment, { children: [
                    idx > 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                    /* @__PURE__ */ jsxRuntime.jsx("span", { children: item })
                  ] }, `${item}-${idx}`)) }),
                  actions && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-6 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3", children: actions })
                ]
              }
            )
          }
        ) : actions && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute inset-x-0 bottom-8 z-30 flex justify-center px-4", children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-auto flex flex-wrap items-center justify-center gap-2.5", children: actions }) }),
        scrollCueText && /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            "aria-hidden": "true",
            className: `pointer-events-none absolute inset-x-0 z-30 flex justify-center ${containedPreview ? "bottom-4" : "bottom-5 md:bottom-24"}`,
            children: /* @__PURE__ */ jsxRuntime.jsxs(
              "div",
              {
                style: { willChange: panelWillChange },
                className: "nb-hero-scroll-cue inline-flex items-center gap-1.5 rounded-full border border-rim bg-surface/75 px-3.5 py-1 font-mono text-[11px] tracking-wide text-ink-secondary backdrop-blur-md",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: scrollCueText }),
                  scrollCueSubtext && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "hidden sm:inline", children: [
                    "\xB7 ",
                    scrollCueSubtext
                  ] })
                ]
              }
            )
          }
        )
      ] })
    }
  );
}

exports.WindowParallaxHero = WindowParallaxHero;
//# sourceMappingURL=WindowParallaxHero.cjs.map
//# sourceMappingURL=WindowParallaxHero.cjs.map