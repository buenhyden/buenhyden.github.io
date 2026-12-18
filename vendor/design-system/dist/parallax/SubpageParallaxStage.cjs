"use client";
'use strict';

var react = require('react');
var jsxRuntime = require('react/jsx-runtime');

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
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function useNanoParallax(trackRef, stageRef) {
  react.useEffect(() => {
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
function SubpageParallaxStage({
  kicker,
  eyebrow,
  metaLine,
  title,
  description,
  dayVariant,
  nightVariant,
  daySrc,
  nightSrc,
  dayAlt,
  nightAlt,
  theme,
  tintOverlayClass,
  categoryTone = "neutral",
  lcpPriority = true,
  onIdleOppositeDecode,
  focalPositionClass = "object-[74%_55%] md:object-[62%_center] lg:object-center",
  containedPreview = false,
  actions
}) {
  const trackRef = react.useRef(null);
  const stageRef = react.useRef(null);
  const [inViewport, setInViewport] = react.useState(true);
  useNanoParallax(trackRef, stageRef);
  react.useEffect(() => {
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
  const heightClasses = containedPreview ? "h-auto min-h-[290px] sm:min-h-[320px] rounded-2xl border border-rim" : "h-auto min-h-[360px] sm:min-h-[400px] lg:min-h-[440px]";
  const padClasses = containedPreview ? "px-4 pt-10 pb-10 sm:px-6 sm:pt-12 sm:pb-12" : "px-4 pt-28 pb-24 sm:px-6 sm:pt-28 sm:pb-26 lg:pb-28";
  const gpuWillChange = inViewport ? "transform" : "auto";
  const RootTag = containedPreview ? "div" : "header";
  return /* @__PURE__ */ jsxRuntime.jsx(
    RootTag,
    {
      "data-ds-parallax-stage": "true",
      "data-category": categoryTone === "neutral" ? void 0 : categoryTone,
      className: `relative w-full ${heightClasses}`,
      children: /* @__PURE__ */ jsxRuntime.jsx(
        "div",
        {
          ref: trackRef,
          className: `relative flex w-full flex-col justify-start ${containedPreview ? "min-h-[290px] sm:min-h-[320px] rounded-2xl" : "min-h-[360px] sm:min-h-[400px] lg:min-h-[440px]"}`,
          children: /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              ref: stageRef,
              className: "relative flex w-full flex-1 flex-col justify-start",
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs(
                  "div",
                  {
                    "aria-hidden": "true",
                    className: `pointer-events-none absolute inset-0 z-0 overflow-hidden ${containedPreview ? "rounded-2xl" : ""}`,
                    children: [
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "div",
                        {
                          style: { willChange: gpuWillChange },
                          className: "nb-parallax-layer nb-substage-plane-0 pointer-events-none absolute inset-0 z-0",
                          children: /* @__PURE__ */ jsxRuntime.jsx(
                            DualLightingStagePlane,
                            {
                              dayVariant,
                              nightVariant,
                              daySrc,
                              nightSrc,
                              dayAlt,
                              nightAlt,
                              theme,
                              sizes: "100vw",
                              placeholderVariant: "portal",
                              categoryTone,
                              lcpPriority,
                              enableParallaxGpu: inViewport,
                              onIdleOppositeDecode,
                              imgClassName: `h-full w-full object-cover ${focalPositionClass}`
                            }
                          )
                        }
                      ),
                      tintOverlayClass && /* @__PURE__ */ jsxRuntime.jsx(
                        "div",
                        {
                          className: `pointer-events-none absolute inset-0 z-10 ${tintOverlayClass}`
                        }
                      ),
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "div",
                        {
                          className: "nb-substage-scrim pointer-events-none absolute inset-0 z-10",
                          style: { background: "var(--bg-hero-scrim)" }
                        }
                      )
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "div",
                  {
                    className: `relative z-20 mx-auto flex w-full max-w-6xl flex-col justify-start ${padClasses}`,
                    children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "nb-substage-panel w-full border-0 bg-transparent px-4 shadow-none sm:px-6", children: [
                      eyebrow ? /* @__PURE__ */ jsxRuntime.jsx("div", { children: eyebrow }) : kicker ? /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs font-medium tracking-wider text-category tabular-nums", children: kicker }) : null,
                      metaLine && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-3 sm:mt-3.5", children: metaLine }),
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "h1",
                        {
                          className: `${metaLine ? "mt-2" : "mt-2.5 sm:mt-3"} max-w-4xl break-keep font-serif text-[clamp(1.625rem,min(3.4vw,5dvh),2.55rem)] font-semibold leading-[1.28] tracking-tight text-ink [text-wrap:balance]`,
                          children: title
                        }
                      ),
                      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-3 max-w-3xl text-sm leading-relaxed text-ink-secondary sm:mt-3.5 sm:text-base", children: description }),
                      actions && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "relative z-30 mt-5 flex flex-wrap items-center gap-3 sm:mt-6", children: actions })
                    ] })
                  }
                )
              ]
            }
          )
        }
      )
    }
  );
}
var SpatialSubStage = SubpageParallaxStage;

exports.SpatialSubStage = SpatialSubStage;
exports.SubpageParallaxStage = SubpageParallaxStage;
//# sourceMappingURL=SubpageParallaxStage.cjs.map
//# sourceMappingURL=SubpageParallaxStage.cjs.map