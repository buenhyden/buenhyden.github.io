"use client";
'use strict';

var React12 = require('react');
var jsxRuntime = require('react/jsx-runtime');
var lucideReact = require('lucide-react');
var NextLink = require('next/link');
var navigation = require('next/navigation');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var React12__default = /*#__PURE__*/_interopDefault(React12);
var NextLink__default = /*#__PURE__*/_interopDefault(NextLink);

// design-system/tokens.ts
var THEME_SKIN_TOKENS = {
  blog: {
    id: "blog",
    cssImportPath: "@buenhyden/design-system/styles/themes/blog.css",
    light: {
      canvas: "#FAF8F5",
      canvasSubtle: "#F4EFE6",
      surface: "#FFFDFA",
      surfaceElevated: "#F3EEE7",
      ink: "#1C1917",
      inkSecondary: "#57534E",
      inkMuted: "#665F5A",
      accent: "#8B6B4A",
      accentSoft: "rgba(139, 107, 74, 0.12)",
      rim: "rgba(28, 25, 23, 0.10)",
      elevation: "0 18px 42px -12px rgba(28, 25, 23, 0.09), 0 4px 12px -2px rgba(28, 25, 23, 0.04)"
    },
    dark: {
      canvas: "#0B0F17",
      canvasSubtle: "#101724",
      surface: "#151D2C",
      surfaceElevated: "#1C273B",
      ink: "#E2E8F0",
      inkSecondary: "#A0AFC2",
      inkMuted: "#8697AE",
      accent: "#93B2D6",
      accentSoft: "rgba(147, 178, 214, 0.15)",
      rim: "rgba(226, 232, 240, 0.13)",
      elevation: "0 24px 56px -12px rgba(3, 7, 18, 0.72), 0 0 0 1px rgba(147, 178, 214, 0.09)"
    }
  },
  business: {
    id: "business",
    cssImportPath: "@buenhyden/design-system/styles/themes/business.css",
    light: {
      canvas: "#F8FAFC",
      canvasSubtle: "#EEF2F6",
      surface: "#FFFFFF",
      surfaceElevated: "#E6ECF4",
      ink: "#0F172A",
      inkSecondary: "#334155",
      inkMuted: "#51627A",
      accent: "#1D4ED8",
      accentSoft: "rgba(29, 78, 216, 0.11)",
      rim: "rgba(15, 23, 42, 0.11)",
      elevation: "0 18px 42px -14px rgba(15, 23, 42, 0.11), 0 4px 12px -2px rgba(15, 23, 42, 0.05)"
    },
    dark: {
      canvas: "#070D19",
      canvasSubtle: "#0C1526",
      surface: "#111C30",
      surfaceElevated: "#17253F",
      ink: "#F1F5F9",
      inkSecondary: "#B4C3D8",
      inkMuted: "#8FA3BE",
      accent: "#60A5FA",
      accentSoft: "rgba(96, 165, 250, 0.16)",
      rim: "rgba(241, 245, 249, 0.14)",
      elevation: "0 24px 56px -12px rgba(2, 6, 23, 0.78), 0 0 0 1px rgba(96, 165, 250, 0.13)"
    }
  },
  service: {
    id: "service",
    cssImportPath: "@buenhyden/design-system/styles/themes/service.css",
    light: {
      canvas: "#F6F7F9",
      canvasSubtle: "#ECEEF3",
      surface: "#FFFFFF",
      surfaceElevated: "#E8EBF2",
      ink: "#111827",
      inkSecondary: "#374151",
      inkMuted: "#586274",
      accent: "#4338CA",
      accentSoft: "rgba(67, 56, 202, 0.11)",
      rim: "rgba(17, 24, 39, 0.10)",
      elevation: "0 14px 34px -12px rgba(17, 24, 39, 0.09), 0 2px 8px -2px rgba(17, 24, 39, 0.04)"
    },
    dark: {
      canvas: "#0C0E14",
      canvasSubtle: "#12151E",
      surface: "#171B26",
      surfaceElevated: "#1F2534",
      ink: "#EEF2F6",
      inkSecondary: "#A9B4C4",
      inkMuted: "#8B98AC",
      accent: "#818CF8",
      accentSoft: "rgba(129, 140, 248, 0.16)",
      rim: "rgba(238, 242, 246, 0.13)",
      elevation: "0 20px 48px -12px rgba(3, 5, 11, 0.78), 0 0 0 1px rgba(129, 140, 248, 0.14)"
    }
  }
};
var CATEGORY_ACCENT_TOKENS = [
  {
    id: "daily",
    toneName: "Sage Olive",
    lightAccent: "#5C7352",
    lightSoft: "rgba(92, 115, 82, 0.13)",
    darkAccent: "#8FAE82",
    darkSoft: "rgba(143, 174, 130, 0.16)"
  },
  {
    id: "travel",
    toneName: "Terracotta Coral",
    lightAccent: "#BF5E44",
    lightSoft: "rgba(191, 94, 68, 0.13)",
    darkAccent: "#E2856B",
    darkSoft: "rgba(226, 133, 107, 0.16)"
  },
  {
    id: "learning",
    toneName: "Amber Ochre",
    lightAccent: "#B27A2E",
    lightSoft: "rgba(178, 122, 46, 0.13)",
    darkAccent: "#DFA95B",
    darkSoft: "rgba(223, 169, 91, 0.16)"
  },
  {
    id: "tech",
    toneName: "Slate Indigo",
    lightAccent: "#4A5D82",
    lightSoft: "rgba(74, 93, 130, 0.13)",
    darkAccent: "#8CA3CE",
    darkSoft: "rgba(140, 163, 206, 0.16)"
  },
  {
    id: "making",
    toneName: "Burnished Copper",
    lightAccent: "#9E5A3C",
    lightSoft: "rgba(158, 90, 60, 0.13)",
    darkAccent: "#D89270",
    darkSoft: "rgba(216, 146, 112, 0.16)"
  },
  {
    id: "culture",
    toneName: "Dusty Plum",
    lightAccent: "#7A4E6D",
    lightSoft: "rgba(122, 78, 109, 0.13)",
    darkAccent: "#C292B4",
    darkSoft: "rgba(194, 146, 180, 0.16)"
  }
];
var SURFACE_ELEVATION_TIERS = [
  {
    tier: 0,
    id: "canvas",
    utilityRecipe: "bg-canvas text-ink"
  },
  {
    tier: 1,
    id: "floating-shell",
    utilityRecipe: "rounded-2xl border border-rim bg-surface/94 shadow-elevation backdrop-blur-xl"
  },
  {
    tier: 2,
    id: "hairline-inset",
    utilityRecipe: "rounded-2xl border border-rim bg-canvas-subtle/50 shadow-none"
  }
];
var FLUID_TYPOGRAPHY_SCALE = [
  {
    id: "display-hero",
    cssSize: "clamp(1.65rem, 3.6vw, 2.55rem)",
    lineHeight: "1.34",
    fontFamily: "serif",
    rules: "MaruBuri + DS-Latin-Serif (102%); word-break: keep-all; text-wrap: balance; dark weight 600;"
  },
  {
    id: "section-h2",
    cssSize: "clamp(1.32rem, 2.2vw, 1.625rem)",
    lineHeight: "1.34",
    fontFamily: "serif",
    rules: "MaruBuri + DS-Latin-Serif; word-break: keep-all; text-wrap: balance;"
  },
  {
    id: "card-h3",
    cssSize: "1.125rem \u2013 1.25rem",
    lineHeight: "1.38",
    fontFamily: "serif",
    rules: "MaruBuri + DS-Latin-Serif; word-break: keep-all;"
  },
  {
    id: "prose-body",
    cssSize: "0.9375rem \u2013 1.03125rem (15px\u201316.5px)",
    lineHeight: "1.74 (EN) \u2013 1.86 (KO)",
    fontFamily: "sans",
    rules: "Pretendard Variable dynamic subset; 65\u201372ch measure; .ds-prose"
  },
  {
    id: "tabular-meta",
    cssSize: "0.75rem (12px WCAG AA floor)",
    lineHeight: "1.45",
    fontFamily: "mono",
    rules: "font-variant-numeric: tabular-nums; >= 12px companion slips; unboxed separators (\xB7)"
  }
];

// design-system/tailwind.preset.ts
var buenhydenTailwindPreset = {
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        canvas: "var(--nb-canvas)",
        "canvas-subtle": "var(--nb-canvas-subtle)",
        surface: "var(--nb-surface)",
        "surface-elevated": "var(--nb-surface-elevated)",
        ink: "var(--nb-ink)",
        "ink-secondary": "var(--nb-ink-secondary)",
        "ink-muted": "var(--nb-ink-muted)",
        accent: "var(--nb-accent)",
        "accent-soft": "var(--nb-accent-soft)",
        category: "var(--nb-category-accent)",
        "category-soft": "var(--nb-category-soft)",
        rim: "var(--nb-rim)"
      },
      boxShadow: {
        elevation: "var(--nb-elevation)"
      },
      fontFamily: {
        serif: [
          "var(--font-noto-serif-kr)",
          "Georgia",
          "Cambria",
          "serif"
        ],
        sans: [
          "var(--font-plus-jakarta)",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Apple SD Gothic Neo"',
          '"Pretendard"',
          '"Noto Sans KR"',
          "sans-serif"
        ],
        mono: [
          "var(--font-jetbrains-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "monospace"
        ]
      }
    }
  }
};
var DesignSystemThemeContext = React12.createContext(null);
function DesignSystemThemeProvider({
  defaultTheme = "light",
  defaultSkin = "blog",
  theme: controlledTheme,
  onThemeChange,
  skin: controlledSkin,
  onSkinChange,
  attribute,
  syncDocumentAttributes = false,
  children
}) {
  const [uncontrolledTheme, setUncontrolledTheme] = React12.useState(defaultTheme);
  const [uncontrolledSkin, setUncontrolledSkin] = React12.useState(defaultSkin);
  const activeTheme = controlledTheme ?? uncontrolledTheme;
  const activeSkin = controlledSkin ?? uncontrolledSkin;
  const shouldSyncDom = syncDocumentAttributes || Boolean(attribute);
  const resolvedThemeAttr = attribute || "data-theme";
  const setTheme = React12.useCallback(
    (next) => {
      if (controlledTheme === void 0) {
        setUncontrolledTheme(next);
      }
      onThemeChange?.(next);
    },
    [controlledTheme, onThemeChange]
  );
  const toggleTheme = React12.useCallback(() => {
    setTheme(activeTheme === "light" ? "dark" : "light");
  }, [activeTheme, setTheme]);
  const setSkin = React12.useCallback(
    (next) => {
      if (controlledSkin === void 0) {
        setUncontrolledSkin(next);
      }
      onSkinChange?.(next);
    },
    [controlledSkin, onSkinChange]
  );
  React12.useEffect(() => {
    if (!shouldSyncDom || typeof document === "undefined") return;
    document.documentElement.setAttribute(resolvedThemeAttr, activeTheme);
    document.documentElement.setAttribute("data-skin", activeSkin);
  }, [activeTheme, activeSkin, resolvedThemeAttr, shouldSyncDom]);
  const value = React12.useMemo(
    () => ({
      theme: activeTheme,
      setTheme,
      toggleTheme,
      skin: activeSkin,
      setSkin
    }),
    [activeTheme, setTheme, toggleTheme, activeSkin, setSkin]
  );
  return /* @__PURE__ */ jsxRuntime.jsx(DesignSystemThemeContext.Provider, { value, children });
}
function useDesignSystemTheme() {
  const ctx = React12.useContext(DesignSystemThemeContext);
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
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function useNanoParallax(trackRef, stageRef) {
  React12.useEffect(() => {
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
var WARM_OPPOSITE_THEME_EVENT = "nb-warm-opposite-theme";
function warmOppositeThemeLayers() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(WARM_OPPOSITE_THEME_EVENT));
}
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
  const containerRef = React12.useRef(null);
  const [hydrateOpposite, setHydrateOpposite] = React12.useState(false);
  const [inViewport, setInViewport] = React12.useState(priority);
  React12.useEffect(() => {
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
  React12.useEffect(() => {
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
  const [failedUrls, setFailedUrls] = React12.useState({});
  const resolvedDayAsset = React12.useMemo(() => {
    if (dayVariant && dayVariant.src && !failedUrls[dayVariant.src]) {
      return dayVariant;
    }
    if (daySrc && !failedUrls[daySrc]) {
      return { src: daySrc };
    }
    return void 0;
  }, [dayVariant, daySrc, failedUrls]);
  const resolvedNightAsset = React12.useMemo(() => {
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
  const trackRef = React12.useRef(null);
  const stageRef = React12.useRef(null);
  const [inViewport, setInViewport] = React12.useState(true);
  useNanoParallax(trackRef, stageRef);
  React12.useEffect(() => {
    if (typeof manualProgress !== "number" || !stageRef.current) return;
    stageRef.current.style.setProperty(
      "--p",
      Math.min(1, Math.max(0, manualProgress)).toFixed(4)
    );
  }, [manualProgress]);
  React12.useEffect(() => {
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
                  metaItems && metaItems.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted sm:mt-4", children: metaItems.map((item, idx) => /* @__PURE__ */ jsxRuntime.jsxs(React12__default.default.Fragment, { children: [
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
  const trackRef = React12.useRef(null);
  const stageRef = React12.useRef(null);
  const [inViewport, setInViewport] = React12.useState(true);
  useNanoParallax(trackRef, stageRef);
  React12.useEffect(() => {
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
function DualModeFilmFilterDefs() {
  return /* @__PURE__ */ jsxRuntime.jsx(
    "svg",
    {
      "aria-hidden": "true",
      focusable: "false",
      className: "pointer-events-none fixed top-0 left-0 h-0 w-0 overflow-hidden opacity-0",
      children: /* @__PURE__ */ jsxRuntime.jsxs("defs", { children: [
        /* @__PURE__ */ jsxRuntime.jsxs("filter", { id: "ds-film-day", colorInterpolationFilters: "sRGB", children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "feColorMatrix",
            {
              type: "matrix",
              values: "\n              1.02  0.02 -0.02  0  0.012\n              0.01  1.00  0.00  0  0.008\n             -0.02  0.01  0.96  0  0.016\n              0     0     0     1  0\n            "
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsxs("feComponentTransfer", { children: [
            /* @__PURE__ */ jsxRuntime.jsx("feFuncR", { type: "linear", slope: "0.96", intercept: "0.022" }),
            /* @__PURE__ */ jsxRuntime.jsx("feFuncG", { type: "linear", slope: "0.96", intercept: "0.020" }),
            /* @__PURE__ */ jsxRuntime.jsx("feFuncB", { type: "linear", slope: "0.95", intercept: "0.024" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs("filter", { id: "ds-film-night", colorInterpolationFilters: "sRGB", children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "feColorMatrix",
            {
              type: "matrix",
              values: "\n              0.88  0.02  0.02  0  0.012\n              0.01  0.90  0.03  0  0.016\n              0.02  0.04  0.96  0  0.028\n              0     0     0     1  0\n            "
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsxs("feComponentTransfer", { children: [
            /* @__PURE__ */ jsxRuntime.jsx("feFuncR", { type: "linear", slope: "0.93", intercept: "0.018" }),
            /* @__PURE__ */ jsxRuntime.jsx("feFuncG", { type: "linear", slope: "0.93", intercept: "0.020" }),
            /* @__PURE__ */ jsxRuntime.jsx("feFuncB", { type: "linear", slope: "0.94", intercept: "0.026" })
          ] })
        ] })
      ] })
    }
  );
}
function buildEmbedIframeUrl(provider, videoId) {
  const cleanId = encodeURIComponent(videoId.trim());
  if (provider === "vimeo") {
    return `https://player.vimeo.com/video/${cleanId}?autoplay=1&dnt=1`;
  }
  return `https://www.youtube-nocookie.com/embed/${cleanId}?autoplay=1&rel=0`;
}
function getAutoFormatMeta(props) {
  switch (props.kind) {
    case "image":
      return (props.preset || "photo") === "diagram" ? "Diagram \xB7 Glare Calibrated" : "35mm Film Tone \xB7 AVIF/WebP";
    case "gif-video":
      return props.durationSec ? `Loop \xB7 MP4/WebM \xB7 ${props.durationSec}s` : "Loop \xB7 MP4/WebM";
    case "short-video":
      return `Clip \xB7 ${props.durationSec}s`;
    case "external-image":
      return props.sourceDomain ? `${props.sourceDomain} \xB7 Dual-Mode Filter` : "External Image \xB7 Dual-Mode Filter";
    case "external-video": {
      const providerName = props.provider === "youtube" ? "YouTube Nocookie" : "Vimeo DNT";
      return props.durationLabel ? `${providerName} \xB7 ${props.durationLabel}` : providerName;
    }
  }
}
function HarmonizedMedia(props) {
  const ctxTheme = useDesignSystemTheme().theme;
  const activeTheme = props.theme ?? ctxTheme;
  const isDark = activeTheme === "dark";
  const [showOriginal, setShowOriginal] = React12.useState(false);
  const [imageFailed, setImageFailed] = React12.useState(false);
  const [posterFailed, setPosterFailed] = React12.useState(false);
  const [iframeActivated, setIframeActivated] = React12.useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = React12.useState(false);
  const gifVideoRef = React12.useRef(null);
  React12.useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const reduced = mql.matches;
      setPrefersReducedMotion(reduced);
      if (reduced && gifVideoRef.current) {
        gifVideoRef.current.pause();
      }
    };
    sync();
    mql.addEventListener?.("change", sync);
    return () => mql.removeEventListener?.("change", sync);
  }, []);
  const aspectRatio = props.aspectRatio || "16 / 10";
  const compareLabels = props.compareLabels || {
    filmTone: "Film Tone",
    originalTone: "Original"
  };
  const playLabel = props.playButtonLabel || "Play video";
  const runtimeFilmFilter = isDark ? "url(#ds-film-night)" : "url(#ds-film-day)";
  const renderFallbackSurface = (titleText, subText) => /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-canvas-subtle via-surface to-surface-elevated p-6 text-center", children: [
    /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Image, { className: "h-6 w-6 text-accent" }),
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2.5 max-w-md break-keep font-serif text-sm font-semibold text-ink", children: titleText }),
    subText && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 font-mono text-[11px] text-ink-muted", children: subText })
  ] });
  const renderCompareButton = () => /* @__PURE__ */ jsxRuntime.jsx(
    "button",
    {
      type: "button",
      onClick: () => setShowOriginal((prev) => !prev),
      "aria-pressed": showOriginal,
      className: "pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/25 bg-black/72 px-3 py-1.5 font-mono text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/88 whitespace-nowrap shrink-0",
      children: showOriginal ? /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Eye, { className: "h-3.5 w-3.5 text-amber-200 shrink-0" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: compareLabels.originalTone })
      ] }) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Aperture, { className: "h-3.5 w-3.5 text-amber-200 shrink-0" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: compareLabels.filmTone })
      ] })
    }
  );
  const renderStageBody = () => {
    switch (props.kind) {
      case "image": {
        const preset = props.preset || "photo";
        const sizes = props.sizes || "(max-width: 768px) 94vw, (max-width: 1200px) 66vw, 780px";
        const canCompare = Boolean(props.allowCompare ?? preset === "photo") && (Boolean(props.originalSrc) || preset === "photo");
        if (imageFailed) {
          return renderFallbackSurface(props.alt, getAutoFormatMeta(props));
        }
        const usingOriginalFile = Boolean(showOriginal && props.originalSrc);
        const toneClasses = preset === "diagram" ? isDark ? "brightness-[0.90] contrast-[1.03]" : "" : showOriginal && !props.originalSrc ? "saturate-115 contrast-105" : isDark && !showOriginal ? "brightness-[0.93] contrast-[1.02]" : "";
        return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
          usingOriginalFile ? (
            // eslint-disable-next-line @next/next/no-img-element
            /* @__PURE__ */ jsxRuntime.jsx(
              "img",
              {
                src: props.originalSrc,
                alt: props.alt,
                loading: "lazy",
                decoding: "async",
                referrerPolicy: "no-referrer",
                onError: () => setImageFailed(true),
                className: "h-full w-full object-cover transition-opacity duration-200"
              }
            )
          ) : /* @__PURE__ */ jsxRuntime.jsxs("picture", { className: "block h-full w-full", children: [
            props.avifSrcSet ? /* @__PURE__ */ jsxRuntime.jsx(
              "source",
              {
                type: "image/avif",
                srcSet: props.avifSrcSet,
                sizes
              }
            ) : null,
            props.webpSrcSet ? /* @__PURE__ */ jsxRuntime.jsx(
              "source",
              {
                type: "image/webp",
                srcSet: props.webpSrcSet,
                sizes
              }
            ) : null,
            /* @__PURE__ */ jsxRuntime.jsx(
              "img",
              {
                src: props.src,
                alt: props.alt,
                loading: "lazy",
                decoding: "async",
                referrerPolicy: "no-referrer",
                onError: () => setImageFailed(true),
                className: `h-full w-full object-cover transition-opacity duration-200 ${toneClasses}`
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/8 dark:ring-white/10" }),
          canCompare && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute top-3 right-3 z-10", children: renderCompareButton() })
        ] });
      }
      case "gif-video": {
        return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "video",
            {
              ref: gifVideoRef,
              autoPlay: !prefersReducedMotion,
              controls: prefersReducedMotion,
              loop: true,
              muted: true,
              playsInline: true,
              preload: "metadata",
              poster: props.posterSrc,
              "aria-label": props.alt || props.caption || "Animated loop",
              className: `h-full w-full object-cover ${isDark ? "brightness-[0.93]" : ""}`,
              children: [
                props.webmSrc ? /* @__PURE__ */ jsxRuntime.jsx("source", { src: props.webmSrc, type: "video/webm" }) : null,
                /* @__PURE__ */ jsxRuntime.jsx("source", { src: props.mp4Src, type: "video/mp4" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/8 dark:ring-white/10" })
        ] });
      }
      case "short-video": {
        if (props.durationSec > 60) {
          const limitTitle = props.durationLimitMessage?.title ?? `Clip exceeds 60s static limit (${props.durationSec}s detected)`;
          const limitDesc = props.durationLimitMessage?.description ?? 'To keep static bundles lightweight, host videos longer than 60 seconds externally using kind="external-video" Lite Facade mode.';
          return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex h-full w-full flex-col items-center justify-center gap-2 bg-canvas-subtle p-6 text-center", children: [
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertCircle, { className: "h-6 w-6 text-accent" }),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-serif text-sm font-semibold text-ink", children: limitTitle }),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "max-w-md text-xs text-ink-secondary", children: limitDesc })
          ] });
        }
        return /* @__PURE__ */ jsxRuntime.jsxs(
          "video",
          {
            controls: true,
            playsInline: true,
            preload: "none",
            poster: props.posterSrc,
            className: `h-full w-full object-cover ${isDark ? "brightness-[0.94]" : ""}`,
            children: [
              props.webmSrc ? /* @__PURE__ */ jsxRuntime.jsx("source", { src: props.webmSrc, type: "video/webm" }) : null,
              /* @__PURE__ */ jsxRuntime.jsx("source", { src: props.mp4Src, type: "video/mp4" })
            ]
          }
        );
      }
      case "external-image": {
        const preset = props.preset || "photo";
        const canCompare = props.allowCompare ?? preset === "photo";
        if (imageFailed) {
          return renderFallbackSurface(
            props.alt,
            props.sourceDomain || "External Linked Image"
          );
        }
        const filterStyle = preset === "photo" && !showOriginal ? { filter: runtimeFilmFilter } : void 0;
        return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "img",
            {
              src: props.src,
              alt: props.alt,
              loading: "lazy",
              decoding: "async",
              referrerPolicy: "no-referrer",
              onError: () => setImageFailed(true),
              style: filterStyle,
              className: `h-full w-full object-cover transition-opacity duration-200 ${preset === "diagram" && isDark ? "brightness-[0.89] contrast-[1.03]" : ""}`
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/8 dark:ring-white/10" }),
          canCompare && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute top-3 right-3 z-10", children: renderCompareButton() })
        ] });
      }
      case "external-video": {
        const embedUrl = buildEmbedIframeUrl(props.provider, props.videoId);
        if (iframeActivated) {
          return /* @__PURE__ */ jsxRuntime.jsx(
            "iframe",
            {
              src: embedUrl,
              title: props.title,
              allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
              allowFullScreen: true,
              referrerPolicy: "strict-origin-when-cross-origin",
              className: "h-full w-full border-0 bg-black"
            }
          );
        }
        return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative h-full w-full", children: [
          props.posterSrc && !posterFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            /* @__PURE__ */ jsxRuntime.jsx(
              "img",
              {
                src: props.posterSrc,
                alt: props.title,
                loading: "lazy",
                decoding: "async",
                referrerPolicy: "no-referrer",
                onError: () => setPosterFailed(true),
                style: { filter: runtimeFilmFilter },
                className: "h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.015]"
              }
            )
          ) : /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-full w-full bg-gradient-to-br from-canvas-subtle via-surface-elevated to-accent-soft" }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "div",
            {
              "aria-hidden": "true",
              className: "pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/38 to-black/15"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/10 dark:ring-white/12" }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "absolute inset-0 z-10 flex flex-col items-center justify-center p-4", children: [
            /* @__PURE__ */ jsxRuntime.jsxs(
              "button",
              {
                type: "button",
                onClick: () => setIframeActivated(true),
                "aria-label": `${playLabel}: ${props.title}`,
                className: "inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-white/35 bg-black/72 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-xl transition-transform duration-150 hover:scale-[1.02] hover:bg-black/85 whitespace-nowrap shrink-0",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Play, { className: "h-4 w-4 fill-current text-amber-200 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: playLabel })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-3 max-w-lg text-center font-serif text-sm font-medium text-white/95 drop-shadow-sm [text-wrap:balance]", children: props.title })
          ] })
        ] });
      }
    }
  };
  const blurBackdrop = "blurDataURL" in props && props.blurDataURL ? props.blurDataURL : null;
  const resolvedMeta = props.metaLabel || getAutoFormatMeta(props);
  return /* @__PURE__ */ jsxRuntime.jsxs("figure", { className: `w-full ${props.className || ""}`, children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        style: {
          aspectRatio,
          backgroundImage: blurBackdrop ? `url(${blurBackdrop})` : void 0,
          backgroundSize: blurBackdrop ? "cover" : void 0,
          backgroundPosition: blurBackdrop ? "center" : void 0
        },
        className: "group relative w-full overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/60",
        children: renderStageBody()
      }
    ),
    (props.caption || resolvedMeta) && /* @__PURE__ */ jsxRuntime.jsxs("figcaption", { className: "mt-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1 text-xs text-ink-secondary", children: [
      props.caption && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "leading-relaxed", children: props.caption }),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] tabular-nums text-ink-muted", children: resolvedMeta })
    ] })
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
  const handlePointerEnter = React12.useCallback(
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
function CanonicalShell({
  as: Component = "div",
  innerKeylinePadding = false,
  skipToContentLabel,
  skipTargetId = "main-content",
  showFilmGrain = false,
  header,
  footer,
  className = "",
  children
}) {
  if (header || footer || skipToContentLabel || showFilmGrain) {
    return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative min-h-screen w-full bg-canvas text-ink", children: [
      skipToContentLabel && /* @__PURE__ */ jsxRuntime.jsx(
        "a",
        {
          href: `#${skipTargetId}`,
          className: "sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[95] focus:inline-flex focus:min-h-10 focus:items-center focus:rounded-full focus:border focus:border-rim focus:bg-surface focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-ink focus:shadow-elevation",
          children: skipToContentLabel
        }
      ),
      showFilmGrain && /* @__PURE__ */ jsxRuntime.jsx(
        "div",
        {
          "aria-hidden": "true",
          className: "nb-film-grain pointer-events-none fixed inset-0 z-[55] opacity-[0.028] mix-blend-overlay"
        }
      ),
      header,
      /* @__PURE__ */ jsxRuntime.jsx(
        "main",
        {
          id: skipTargetId,
          tabIndex: -1,
          className: `relative w-full focus:outline-none ${className}`,
          children
        }
      ),
      footer
    ] });
  }
  return /* @__PURE__ */ jsxRuntime.jsx(
    Component,
    {
      className: `mx-auto w-full max-w-6xl px-4 sm:px-6 ${className}`,
      children: innerKeylinePadding ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "px-4 sm:px-6", children }) : children
    }
  );
}
function OverlappingDeck({
  id,
  categoryScope = "all",
  overlapClass,
  className = "",
  children
}) {
  const resolvedOverlap = overlapClass ?? "-mt-8 sm:-mt-10 lg:-mt-12";
  return /* @__PURE__ */ jsxRuntime.jsx(
    "section",
    {
      id,
      "data-category": categoryScope === "all" ? void 0 : categoryScope,
      className: `${resolvedOverlap} relative z-20 mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 sm:pb-24 ${className}`,
      children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-full rounded-2xl border border-rim bg-surface/94 p-5 shadow-elevation backdrop-blur-xl transition-colors duration-500 sm:p-8 lg:p-10", children })
    }
  );
}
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
  const [mobileExpanded, setMobileExpanded] = React12.useState(false);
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
function LocaleSwitcher({
  locales,
  activeLocale,
  onSelectLocale,
  ariaLabel = "Select language",
  variant = "dropdown",
  open: controlledOpen,
  onOpenChange,
  className = ""
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = React12.useState(false);
  const [popoverCoords, setPopoverCoords] = React12.useState(null);
  const open = controlledOpen ?? uncontrolledOpen;
  const triggerRef = React12.useRef(null);
  const popoverRef = React12.useRef(null);
  const popoverId = React12.useId();
  const setOpen = React12.useCallback(
    (next) => {
      if (controlledOpen === void 0) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange]
  );
  const current = locales.find((item) => item.code === activeLocale) || locales[0];
  const syncPopoverPosition = React12.useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === "undefined") return;
    const rect = trigger.getBoundingClientRect();
    setPopoverCoords({
      top: Math.round(rect.bottom + 8),
      right: Math.max(16, Math.round(window.innerWidth - rect.right))
    });
  }, []);
  React12.useEffect(() => {
    if (variant !== "dropdown") return;
    const el = popoverRef.current;
    if (!el || typeof el.showPopover !== "function") return;
    if (open) {
      syncPopoverPosition();
      try {
        if (!el.matches(":popover-open")) {
          el.showPopover();
        }
      } catch {
      }
    } else {
      try {
        if (el.matches(":popover-open")) {
          el.hidePopover();
        }
      } catch {
      }
    }
  }, [open, variant, syncPopoverPosition]);
  React12.useEffect(() => {
    if (variant !== "dropdown") return;
    const el = popoverRef.current;
    if (!el) return;
    const handleToggle = (event) => {
      const nextState = event.newState === "open";
      if (nextState) {
        syncPopoverPosition();
      }
      if (nextState !== open) {
        setOpen(nextState);
      }
    };
    el.addEventListener("toggle", handleToggle);
    return () => el.removeEventListener("toggle", handleToggle);
  }, [variant, open, setOpen, syncPopoverPosition]);
  React12.useEffect(() => {
    if (!open || variant !== "dropdown") return;
    const handleViewportChange = () => syncPopoverPosition();
    window.addEventListener("resize", handleViewportChange, { passive: true });
    window.addEventListener("scroll", handleViewportChange, { passive: true });
    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange);
    };
  }, [open, variant, syncPopoverPosition]);
  if (!current) return null;
  if (variant === "segmented") {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        role: "group",
        "aria-label": ariaLabel,
        className: `grid grid-cols-2 gap-2 ${className}`,
        children: locales.map((loc) => {
          const active = loc.code === activeLocale;
          return /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              "aria-pressed": active,
              onClick: () => onSelectLocale(loc.code),
              className: `flex min-h-10 items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${active ? "border-ink bg-ink text-canvas" : "border-rim bg-surface text-ink-secondary hover:text-ink"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono", children: loc.short }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: loc.label })
                ] }),
                typeof loc.count === "number" && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] tabular-nums opacity-80", children: loc.count })
              ]
            },
            loc.code
          );
        })
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: `relative ${className}`, children: [
    /* @__PURE__ */ jsxRuntime.jsxs(
      "button",
      {
        ref: triggerRef,
        type: "button",
        popoverTarget: popoverId,
        onClick: (e) => {
          if (typeof popoverRef.current?.showPopover !== "function") {
            e.preventDefault();
            setOpen(!open);
          }
        },
        "aria-expanded": open,
        "aria-controls": popoverId,
        "aria-label": ariaLabel,
        className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-rim bg-canvas/75 px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-elevated whitespace-nowrap shrink-0",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Globe, { className: "h-3.5 w-3.5 text-accent shrink-0" }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono", children: current.short }),
          /* @__PURE__ */ jsxRuntime.jsx(
            lucideReact.ChevronDown,
            {
              className: `h-3 w-3 text-ink-muted transition-transform duration-200 ${open ? "rotate-180 text-accent" : ""}`
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        ref: popoverRef,
        id: popoverId,
        popover: "auto",
        style: popoverCoords ? {
          top: `${popoverCoords.top}px`,
          right: `${popoverCoords.right}px`,
          left: "auto",
          bottom: "auto"
        } : void 0,
        className: "ds-native-popover fixed m-0 w-44 max-w-[calc(100vw-2rem)] rounded-2xl border border-rim bg-surface/96 p-1.5 text-ink shadow-elevation backdrop-blur-2xl",
        children: /* @__PURE__ */ jsxRuntime.jsx("ul", { "aria-label": ariaLabel, className: "space-y-0.5", children: locales.map((loc) => {
          const isSelected = loc.code === activeLocale;
          return /* @__PURE__ */ jsxRuntime.jsx("li", { children: /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              "aria-current": isSelected ? "true" : void 0,
              onClick: () => {
                onSelectLocale(loc.code);
                setOpen(false);
                try {
                  popoverRef.current?.hidePopover?.();
                } catch {
                }
              },
              className: `flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors whitespace-nowrap ${isSelected ? "bg-accent-soft font-semibold text-ink" : "text-ink-secondary hover:bg-surface-elevated hover:text-ink"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] text-accent", children: loc.short }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: loc.label })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1.5 font-mono text-[10.5px] tabular-nums text-ink-muted", children: [
                  typeof loc.count === "number" && /* @__PURE__ */ jsxRuntime.jsx("span", { children: loc.count }),
                  isSelected && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Check, { className: "h-3.5 w-3.5 text-accent" })
                ] })
              ]
            }
          ) }, loc.code);
        }) })
      }
    )
  ] });
}
function UmbrellaFloatingNav({
  brandName,
  brandHref = "/",
  isBrandActive = false,
  umbrellaGroups = [],
  directLinks = [],
  onOpenSearch,
  searchLabel = "Search",
  searchShortcutHint = "\u2318K",
  locales,
  activeLocale,
  onSelectLocale,
  localeSectionLabel = "Language",
  theme,
  onToggleTheme,
  themeToggleLabel = "Toggle theme",
  primaryAction,
  readingProgress = null,
  openMenuLabel = "Open menu",
  closeMenuLabel = "Close menu",
  containedPreview = false,
  hideAtTop = false,
  onNavigateHref,
  onHoverHref
}) {
  const [openGroupId, setOpenGroupId] = React12.useState(null);
  const [mobileOpen, setMobileOpen] = React12.useState(false);
  const [isAtTop, setIsAtTop] = React12.useState(hideAtTop && !containedPreview);
  const [dropdownCoords, setDropdownCoords] = React12.useState({});
  const navIdPrefix = React12.useId();
  const navRef = React12.useRef(null);
  const mobileDialogRef = React12.useRef(null);
  const triggerRefs = React12.useRef({});
  const popoverRefs = React12.useRef({});
  const hideAllPopovers = React12.useCallback(() => {
    for (const el of Object.values(popoverRefs.current)) {
      try {
        if (el && el.matches(":popover-open")) {
          el.hidePopover();
        }
      } catch {
      }
    }
  }, []);
  const closeAll = React12.useCallback(() => {
    setOpenGroupId(null);
    setMobileOpen(false);
    hideAllPopovers();
    const dialog = mobileDialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
  }, [hideAllPopovers]);
  const syncDropdownPosition = React12.useCallback((groupId) => {
    const trigger = triggerRefs.current[groupId];
    if (!trigger || typeof window === "undefined") return;
    const rect = trigger.getBoundingClientRect();
    const panelWidth = Math.min(304, window.innerWidth - 32);
    const centeredLeft = rect.left + rect.width / 2 - panelWidth / 2;
    const clampedLeft = Math.max(
      16,
      Math.min(centeredLeft, window.innerWidth - panelWidth - 16)
    );
    setDropdownCoords((prev) => ({
      ...prev,
      [groupId]: {
        top: Math.round(rect.bottom + 10),
        left: Math.round(clampedLeft)
      }
    }));
  }, []);
  React12.useEffect(() => {
    if (!hideAtTop || containedPreview || typeof window === "undefined") {
      setIsAtTop(false);
      return;
    }
    const updateTopState = () => {
      setIsAtTop(window.scrollY <= 48);
    };
    updateTopState();
    window.addEventListener("scroll", updateTopState, { passive: true });
    return () => window.removeEventListener("scroll", updateTopState);
  }, [hideAtTop, containedPreview]);
  React12.useEffect(() => {
    if (containedPreview) return;
    const dialog = mobileDialogRef.current;
    if (!dialog) return;
    if (mobileOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [mobileOpen, containedPreview]);
  React12.useEffect(() => {
    if (containedPreview) return;
    const dialog = mobileDialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = "";
      setMobileOpen(false);
    };
    dialog.addEventListener("close", handleClose);
    const needsLightDismissFallback = typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype);
    if (!needsLightDismissFallback) {
      return () => dialog.removeEventListener("close", handleClose);
    }
    let pressedOutside = false;
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    };
    const handlePointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [containedPreview]);
  React12.useEffect(() => {
    if (!openGroupId || openGroupId === "__locale__" || containedPreview) return;
    syncDropdownPosition(openGroupId);
    const onViewportChange = () => syncDropdownPosition(openGroupId);
    window.addEventListener("resize", onViewportChange, { passive: true });
    window.addEventListener("scroll", onViewportChange, { passive: true });
    return () => {
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange);
    };
  }, [openGroupId, containedPreview, syncDropdownPosition]);
  React12.useEffect(() => {
    if (!containedPreview) return;
    const onPointerDown = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenGroupId(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpenGroupId(null);
        setMobileOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [containedPreview]);
  const handleItemNavigate = (e, href) => {
    closeAll();
    if (onNavigateHref) {
      e.preventDefault();
      onNavigateHref(href);
    }
  };
  const isDark = theme === "dark";
  const isCapsuleHidden = hideAtTop && !containedPreview && isAtTop && !mobileOpen && !openGroupId;
  const clampedProgress = typeof readingProgress === "number" ? Math.min(1, Math.max(0, readingProgress)) : null;
  const renderMobileSheetContent = () => /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-3", children: [
    umbrellaGroups.map((group) => /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: "rounded-xl border border-rim bg-canvas-subtle/50 p-3",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-serif text-sm font-semibold text-ink", children: group.label }),
          group.featuredItem && /* @__PURE__ */ jsxRuntime.jsxs(
            AppLink_default,
            {
              href: group.featuredItem.href,
              "aria-current": group.featuredItem.active ? "page" : void 0,
              onClick: (e) => handleItemNavigate(e, group.featuredItem.href),
              className: `mt-2 flex min-h-10 items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${group.featuredItem.active ? "border-accent/55 bg-accent-soft/65 font-semibold text-ink" : "border-rim bg-surface text-ink"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: group.featuredItem.label }),
                group.featuredItem.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "ml-1.5 font-mono text-[11px] tabular-nums text-accent shrink-0", children: group.featuredItem.count })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2", children: group.items.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
            AppLink_default,
            {
              href: item.href,
              "data-category": item.categoryTone,
              "aria-current": item.active ? "page" : void 0,
              onClick: (e) => handleItemNavigate(e, item.href),
              className: `flex min-h-10 items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors ${item.active ? "border-category/50 bg-category-soft font-semibold text-category" : "border-rim bg-surface font-medium text-ink"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: item.label }),
                item.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: `ml-1.5 font-mono text-[11px] tabular-nums shrink-0 ${item.active ? "text-category" : "text-ink-muted"}`,
                    children: item.count
                  }
                )
              ]
            },
            item.id
          )) })
        ]
      },
      group.id
    )),
    directLinks.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "rounded-xl border border-rim bg-canvas-subtle/50 p-3", children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: "grid grid-cols-1 gap-1.5 sm:grid-cols-2", children: directLinks.map((link) => /* @__PURE__ */ jsxRuntime.jsx(
      AppLink_default,
      {
        href: link.href,
        "aria-current": link.active ? "page" : void 0,
        onClick: (e) => handleItemNavigate(e, link.href),
        className: `flex min-h-10 items-center rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${link.active ? "border-accent/55 bg-accent-soft/65 font-semibold text-ink" : "border-rim bg-surface text-ink"}`,
        children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: link.label })
      },
      link.id
    )) }) }),
    locales && activeLocale && onSelectLocale && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "rounded-xl border border-rim bg-canvas-subtle/50 p-3 space-y-2", children: [
      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-semibold text-ink", children: localeSectionLabel }),
      /* @__PURE__ */ jsxRuntime.jsx(
        LocaleSwitcher,
        {
          variant: "segmented",
          locales,
          activeLocale,
          onSelectLocale: (code) => {
            onSelectLocale(code);
            closeAll();
          }
        }
      )
    ] })
  ] });
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "header",
    {
      ref: navRef,
      "data-ds-floating-nav": "true",
      ...isCapsuleHidden ? { inert: "" } : {},
      style: clampedProgress !== null ? {
        "--nav-progress": clampedProgress.toFixed(4)
      } : void 0,
      className: containedPreview ? "relative z-30 w-full" : `pointer-events-none fixed inset-x-0 top-3.5 z-50 transition-all duration-300 motion-reduce:transition-none sm:top-4 ${isCapsuleHidden ? "opacity-0 -translate-y-2" : "opacity-100 translate-y-0"}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: containedPreview ? "w-full" : "mx-auto w-full max-w-6xl px-4 sm:px-6",
            children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "pointer-events-auto relative flex h-14 items-center justify-between gap-4 rounded-full border border-rim bg-surface/88 px-4 shadow-elevation backdrop-blur-xl sm:gap-8 sm:px-6", children: [
              /* @__PURE__ */ jsxRuntime.jsxs(
                AppLink_default,
                {
                  href: brandHref,
                  onHoverHref,
                  onClick: (e) => handleItemNavigate(e, brandHref),
                  "aria-current": isBrandActive ? "page" : void 0,
                  className: "relative py-1 font-serif text-lg font-semibold tracking-tight text-ink transition-opacity hover:opacity-80 whitespace-nowrap shrink-0",
                  children: [
                    /* @__PURE__ */ jsxRuntime.jsx("span", { children: brandName }),
                    isBrandActive && /* @__PURE__ */ jsxRuntime.jsx(
                      "span",
                      {
                        "aria-hidden": "true",
                        className: "pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full bg-accent/75"
                      }
                    )
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsxs(
                "nav",
                {
                  "aria-label": "Primary Navigation",
                  className: "hidden md:flex items-center gap-2",
                  children: [
                    umbrellaGroups.map((group) => {
                      const isOpen = openGroupId === group.id;
                      const panelId = `${navIdPrefix}-group-${group.id}`;
                      const coords = dropdownCoords[group.id];
                      const renderGroupPanelBody = () => /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                        group.featuredItem && /* @__PURE__ */ jsxRuntime.jsxs(
                          AppLink_default,
                          {
                            href: group.featuredItem.href,
                            onHoverHref,
                            onClick: (e) => handleItemNavigate(e, group.featuredItem.href),
                            className: `mb-2.5 flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition-colors ${group.featuredItem.active ? "border-accent/50 bg-accent-soft/60" : "border-rim bg-canvas-subtle/50 hover:bg-surface-elevated"}`,
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "truncate text-xs font-semibold text-ink", children: group.featuredItem.label }),
                                group.featuredItem.subtitle && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "truncate text-[11px] text-ink-muted", children: group.featuredItem.subtitle })
                              ] }),
                              group.featuredItem.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "ml-2 font-mono text-xs tabular-nums text-accent shrink-0", children: group.featuredItem.count })
                            ]
                          }
                        ),
                        group.sectionHeading && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "px-2 pb-1.5 font-mono text-[10.5px] tracking-wide text-ink-muted", children: group.sectionHeading }),
                        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "space-y-0.5", children: group.items.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
                          AppLink_default,
                          {
                            href: item.href,
                            onHoverHref,
                            "data-category": item.categoryTone,
                            "aria-current": item.active ? "page" : void 0,
                            onClick: (e) => handleItemNavigate(e, item.href),
                            className: `flex min-h-9 items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors ${item.active ? "border-category/45 bg-category-soft font-semibold text-ink" : "border-transparent text-ink-secondary hover:bg-surface-elevated hover:text-ink"}`,
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                                /* @__PURE__ */ jsxRuntime.jsx(
                                  "p",
                                  {
                                    className: `truncate ${item.active ? "font-semibold text-category" : "font-medium text-ink"}`,
                                    children: item.label
                                  }
                                ),
                                item.subtitle && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "truncate text-[11px] text-ink-muted", children: item.subtitle })
                              ] }),
                              item.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx(
                                "span",
                                {
                                  className: `ml-2 font-mono tabular-nums shrink-0 ${item.active ? "font-semibold text-category" : "text-ink-muted"}`,
                                  children: item.count
                                }
                              )
                            ]
                          },
                          item.id
                        )) })
                      ] });
                      return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative", children: [
                        /* @__PURE__ */ jsxRuntime.jsxs(
                          "button",
                          {
                            ref: (node) => {
                              triggerRefs.current[group.id] = node;
                            },
                            type: "button",
                            popoverTarget: containedPreview ? void 0 : panelId,
                            onClick: (e) => {
                              if (containedPreview) {
                                setOpenGroupId(
                                  (prev) => prev === group.id ? null : group.id
                                );
                                return;
                              }
                              syncDropdownPosition(group.id);
                              if (typeof popoverRefs.current[group.id]?.showPopover !== "function") {
                                e.preventDefault();
                                setOpenGroupId(
                                  (prev) => prev === group.id ? null : group.id
                                );
                              }
                            },
                            "aria-expanded": isOpen,
                            "aria-controls": panelId,
                            className: `relative inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${isOpen || group.active ? "bg-accent-soft/75 text-ink" : "text-ink-secondary hover:bg-surface-elevated/80 hover:text-ink"}`,
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsx("span", { children: group.label }),
                              group.active && /* @__PURE__ */ jsxRuntime.jsx(
                                "span",
                                {
                                  "aria-hidden": "true",
                                  className: "h-1.5 w-1.5 rounded-full bg-accent shrink-0"
                                }
                              ),
                              /* @__PURE__ */ jsxRuntime.jsx(
                                lucideReact.ChevronDown,
                                {
                                  className: `h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? "rotate-180 text-accent" : ""}`
                                }
                              )
                            ]
                          }
                        ),
                        containedPreview ? isOpen && /* @__PURE__ */ jsxRuntime.jsx(
                          "div",
                          {
                            id: panelId,
                            className: "absolute left-1/2 top-12 z-50 w-76 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-rim bg-surface/96 p-3.5 shadow-elevation backdrop-blur-2xl",
                            children: renderGroupPanelBody()
                          }
                        ) : /* @__PURE__ */ jsxRuntime.jsx(
                          "div",
                          {
                            ref: (node) => {
                              popoverRefs.current[group.id] = node;
                            },
                            id: panelId,
                            popover: "auto",
                            onToggle: (event) => {
                              const nativeEv = event.nativeEvent;
                              const nextOpen = nativeEv.newState === "open";
                              if (nextOpen) {
                                syncDropdownPosition(group.id);
                                setOpenGroupId(group.id);
                              } else {
                                setOpenGroupId(
                                  (prev) => prev === group.id ? null : prev
                                );
                              }
                            },
                            style: coords ? {
                              top: `${coords.top}px`,
                              left: `${coords.left}px`,
                              right: "auto",
                              bottom: "auto"
                            } : void 0,
                            className: "ds-native-popover fixed m-0 w-76 max-w-[calc(100vw-2rem)] rounded-2xl border border-rim bg-surface/96 p-3.5 text-ink shadow-elevation backdrop-blur-2xl",
                            children: renderGroupPanelBody()
                          }
                        )
                      ] }, group.id);
                    }),
                    directLinks.map((link) => /* @__PURE__ */ jsxRuntime.jsx(
                      AppLink_default,
                      {
                        href: link.href,
                        onHoverHref,
                        onClick: (e) => handleItemNavigate(e, link.href),
                        className: `inline-flex h-9 items-center px-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${link.active ? "text-ink underline decoration-accent decoration-2 underline-offset-4" : "text-ink-secondary hover:text-ink hover:underline hover:underline-offset-4"}`,
                        children: link.label
                      },
                      link.id
                    ))
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-1.5 sm:gap-2 shrink-0", children: [
                onOpenSearch && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        closeAll();
                        onOpenSearch();
                      },
                      title: `${searchLabel} (${searchShortcutHint})`,
                      "aria-label": `${searchLabel} (${searchShortcutHint})`,
                      className: "inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-full border border-rim bg-canvas/75 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-elevated hover:text-ink md:h-9 md:w-auto md:px-3 whitespace-nowrap shrink-0",
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: "h-4 w-4 text-accent md:h-3.5 md:w-3.5 shrink-0" }),
                        /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: "hidden font-mono text-[11px] text-ink-muted md:inline", children: searchShortcutHint })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "span",
                    {
                      "aria-hidden": "true",
                      className: "hidden h-4 w-px bg-rim md:inline-block"
                    }
                  )
                ] }),
                locales && activeLocale && onSelectLocale && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "hidden md:block", children: /* @__PURE__ */ jsxRuntime.jsx(
                  LocaleSwitcher,
                  {
                    locales,
                    activeLocale,
                    onSelectLocale: (code) => {
                      setOpenGroupId(null);
                      onSelectLocale(code);
                    },
                    open: openGroupId === "__locale__",
                    onOpenChange: (nextOpen) => setOpenGroupId(nextOpen ? "__locale__" : null)
                  }
                ) }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: onToggleTheme,
                    onPointerEnter: warmOppositeThemeLayers,
                    onFocus: warmOppositeThemeLayers,
                    title: themeToggleLabel,
                    "aria-label": themeToggleLabel,
                    className: "inline-flex h-10 w-10 items-center justify-center rounded-full border border-rim bg-canvas/75 text-ink transition-colors hover:bg-surface-elevated md:h-9 md:w-9 shrink-0",
                    children: isDark ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Moon, { className: "h-4 w-4 text-accent md:h-3.5 md:w-3.5" }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Sun, { className: "h-4 w-4 text-accent md:h-3.5 md:w-3.5" })
                  }
                ),
                primaryAction && (primaryAction.href ? /* @__PURE__ */ jsxRuntime.jsx(
                  AppLink_default,
                  {
                    href: primaryAction.href,
                    onClick: (e) => handleItemNavigate(e, primaryAction.href),
                    className: "hidden sm:inline-flex h-9 items-center rounded-full bg-ink px-4 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap shrink-0",
                    children: primaryAction.label
                  }
                ) : /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: primaryAction.onClick,
                    className: "hidden sm:inline-flex h-9 items-center rounded-full bg-ink px-4 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap shrink-0",
                    children: primaryAction.label
                  }
                )),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setOpenGroupId(null);
                      setMobileOpen((prev) => !prev);
                    },
                    "aria-expanded": mobileOpen,
                    "aria-label": mobileOpen ? closeMenuLabel : openMenuLabel,
                    className: "inline-flex h-10 w-10 items-center justify-center rounded-full border border-rim bg-canvas/75 text-ink transition-colors hover:bg-surface-elevated md:hidden shrink-0",
                    children: mobileOpen ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Menu, { className: "h-4 w-4" })
                  }
                )
              ] }),
              clampedProgress !== null && /* @__PURE__ */ jsxRuntime.jsx(
                "div",
                {
                  "aria-hidden": "true",
                  className: "pointer-events-none absolute inset-x-5 bottom-0 h-[1.5px] overflow-hidden rounded-full sm:inset-x-6",
                  children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: "nb-reading-progress h-full w-full bg-accent" })
                }
              )
            ] })
          }
        ),
        containedPreview ? mobileOpen && /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            role: "region",
            "aria-label": "Mobile Navigation",
            className: "mt-3 rounded-2xl border border-rim bg-surface/96 p-4 shadow-elevation backdrop-blur-2xl md:hidden",
            children: renderMobileSheetContent()
          }
        ) : /* @__PURE__ */ jsxRuntime.jsxs(
          "dialog",
          {
            ref: mobileDialogRef,
            "data-ds-no-print": "true",
            "aria-label": "Mobile Navigation",
            ...{ closedby: "any" },
            className: "ds-native-modal fixed inset-x-3 top-20 bottom-4 m-0 max-h-[calc(100dvh-6rem)] w-[calc(100%-1.5rem)] max-w-none flex-col overflow-hidden rounded-2xl border border-rim bg-surface/96 p-0 text-ink shadow-elevation backdrop-blur-2xl open:flex md:hidden",
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between border-b border-rim px-4 py-3", children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-serif text-base font-semibold text-ink", children: brandName }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => mobileDialogRef.current?.close(),
                    "aria-label": closeMenuLabel,
                    className: "inline-flex h-9 w-9 items-center justify-center rounded-full border border-rim bg-canvas/75 text-ink transition-colors hover:bg-surface-elevated",
                    children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-4 w-4" })
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 overflow-y-auto p-4", children: renderMobileSheetContent() })
            ]
          }
        )
      ]
    }
  );
}
var DEFAULT_STATUS_LABELS = {
  neutral: "NOTE",
  info: "INFO",
  success: "VERIFIED",
  warning: "CAUTION",
  danger: "ALERT"
};
function renderToneIcon(tone) {
  switch (tone) {
    case "success":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.CheckCircle2, { className: "h-4 w-4 text-accent shrink-0" });
    case "warning":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertTriangle, { className: "h-4 w-4 text-accent shrink-0" });
    case "danger":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ShieldAlert, { className: "h-4 w-4 text-accent shrink-0" });
    case "info":
    case "neutral":
    default:
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Info, { className: "h-4 w-4 text-accent shrink-0" });
  }
}
function FeedbackBanner({
  tone = "info",
  statusLabel,
  title,
  description,
  action,
  onDismiss,
  dismissLabel = "Dismiss notice",
  className = ""
}) {
  const role = tone === "danger" || tone === "warning" ? "alert" : "status";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      role,
      className: `flex w-full flex-col justify-between gap-4 rounded-2xl border border-rim bg-canvas-subtle/55 p-4 shadow-none sm:flex-row sm:items-center sm:px-5 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-w-0 items-start gap-3", children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-0.5", children: renderToneIcon(tone) }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0 space-y-1", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] font-semibold tracking-wider text-accent", children: statusLabel ?? DEFAULT_STATUS_LABELS[tone] }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "font-mono text-xs text-ink-muted", children: "\xB7" }),
              /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-semibold text-ink sm:text-[13px]", children: title })
            ] }),
            description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs leading-relaxed text-ink-secondary", children: description })
          ] })
        ] }),
        (action || onDismiss) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
          action,
          onDismiss && /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: onDismiss,
              "aria-label": dismissLabel,
              className: "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rim bg-surface text-ink-muted transition-colors hover:text-ink",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-3.5 w-3.5" })
            }
          )
        ] })
      ]
    }
  );
}
function EmptyStatePanel({
  kicker,
  title,
  description,
  icon,
  resetLabel,
  onReset,
  secondaryAction,
  suggestionsSlot,
  className = ""
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `w-full rounded-2xl border border-rim bg-canvas-subtle/50 p-6 text-center shadow-none sm:p-10 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mx-auto flex max-w-lg flex-col items-center", children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-rim bg-surface text-accent", children: icon ?? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.SearchX, { className: "h-5 w-5" }) }),
          kicker && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-3 font-mono text-xs text-accent", children: kicker }),
          /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-2 break-keep font-serif text-lg font-semibold text-ink sm:text-xl [text-wrap:balance]", children: title }),
          description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm", children: description }),
          (onReset || secondaryAction) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-6 flex flex-wrap items-center justify-center gap-2.5", children: [
            onReset && resetLabel && /* @__PURE__ */ jsxRuntime.jsxs(
              "button",
              {
                type: "button",
                onClick: onReset,
                className: "inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.RotateCcw, { className: "h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: resetLabel })
                ]
              }
            ),
            secondaryAction
          ] })
        ] }),
        suggestionsSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-8 border-t border-rim pt-6 text-left", children: suggestionsSlot })
      ]
    }
  );
}
function FloatingToast({
  message,
  icon,
  actionLabel,
  onAction,
  onDismiss,
  position = "bottom-center",
  inlinePreview = false
}) {
  const toastRef = React12.useRef(null);
  React12.useEffect(() => {
    if (inlinePreview) return;
    const el = toastRef.current;
    if (!el || typeof el.showPopover !== "function") return;
    if (message) {
      try {
        if (!el.matches(":popover-open")) {
          el.showPopover();
        }
      } catch {
      }
    } else {
      try {
        if (el.matches(":popover-open")) {
          el.hidePopover();
        }
      } catch {
      }
    }
  }, [message, inlinePreview]);
  if (!message) return null;
  const positionClass = inlinePreview ? "relative inline-flex" : position === "bottom-right" ? "fixed inset-auto right-6 bottom-6 m-0 inline-flex" : "fixed inset-auto bottom-6 left-1/2 m-0 inline-flex -translate-x-1/2";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      ref: toastRef,
      popover: inlinePreview ? void 0 : "manual",
      role: "status",
      "aria-live": "polite",
      "data-ds-no-print": "true",
      className: `${positionClass} items-center gap-2.5 rounded-full border border-rim bg-surface/96 px-4 py-2 text-xs font-medium text-ink shadow-elevation backdrop-blur-xl whitespace-nowrap`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex text-accent shrink-0", children: icon ?? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Check, { className: "h-3.5 w-3.5" }) }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: message }),
        actionLabel && onAction && /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            onClick: onAction,
            className: "ml-1 font-mono text-xs font-semibold text-accent underline underline-offset-2 hover:opacity-80",
            children: actionLabel
          }
        ),
        onDismiss && /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            onClick: onDismiss,
            "aria-label": "Close notification",
            className: "ml-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-ink-muted hover:text-ink",
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-3 w-3" })
          }
        )
      ]
    }
  );
}
function SkeletonBlock({
  variant = "card",
  lines = 3,
  aspectRatio = "16 / 10",
  className = ""
}) {
  if (variant === "media") {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        "aria-hidden": "true",
        style: { aspectRatio },
        className: `w-full animate-pulse rounded-2xl border border-rim bg-canvas-subtle/75 motion-reduce:animate-none ${className}`
      }
    );
  }
  if (variant === "table-row") {
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        "aria-hidden": "true",
        className: `flex w-full animate-pulse items-center justify-between gap-4 border-b border-rim py-3.5 motion-reduce:animate-none ${className}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-3.5 w-1/4 rounded bg-canvas-subtle" }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-3.5 w-1/3 rounded bg-canvas-subtle" }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-3.5 w-16 rounded bg-canvas-subtle" })
        ]
      }
    );
  }
  if (variant === "prose") {
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        "aria-hidden": "true",
        className: `w-full animate-pulse space-y-3 motion-reduce:animate-none ${className}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-5 w-2/5 rounded-md bg-canvas-subtle" }),
          Array.from({ length: lines }, (_, idx) => /* @__PURE__ */ jsxRuntime.jsx(
            "div",
            {
              className: `h-3.5 rounded bg-canvas-subtle ${idx === lines - 1 ? "w-3/4" : "w-full"}`
            },
            idx
          ))
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      "aria-hidden": "true",
      className: `w-full animate-pulse rounded-2xl border border-rim bg-canvas-subtle/45 p-5 space-y-4 motion-reduce:animate-none ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            style: { aspectRatio },
            className: "w-full rounded-xl bg-canvas-subtle"
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-2.5", children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-3 w-24 rounded bg-canvas-subtle" }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-5 w-4/5 rounded bg-canvas-subtle" }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-3.5 w-full rounded bg-canvas-subtle" })
        ] })
      ]
    }
  );
}
function ModalDialogShell({
  open,
  onClose,
  title,
  kicker,
  description,
  closeLabel = "Close dialog",
  maxWidthClass = "max-w-xl",
  footerSlot,
  children
}) {
  const dialogRef = React12.useRef(null);
  const onCloseRef = React12.useRef(onClose);
  const titleId = React12.useId();
  React12.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  React12.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);
  React12.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = "";
      onCloseRef.current();
    };
    dialog.addEventListener("close", handleClose);
    const needsLightDismissFallback = typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype);
    if (!needsLightDismissFallback) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }
    let pressedOutside = false;
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    };
    const handlePointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "dialog",
    {
      ref: dialogRef,
      "data-ds-no-print": "true",
      "aria-labelledby": titleId,
      ...{ closedby: "any" },
      className: `ds-native-modal m-auto max-h-[84vh] w-[calc(100%-2rem)] ${maxWidthClass} flex-col overflow-hidden rounded-2xl border border-rim bg-surface/96 p-0 text-ink shadow-elevation backdrop-blur-2xl open:flex`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-start justify-between gap-4 border-b border-rim px-5 py-4 sm:px-6", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
            kicker && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs font-medium text-accent", children: kicker }),
            /* @__PURE__ */ jsxRuntime.jsx(
              "h2",
              {
                id: titleId,
                className: "mt-0.5 break-keep font-serif text-lg font-semibold text-ink sm:text-xl",
                children: title
              }
            ),
            description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs text-ink-secondary", children: description })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: () => dialogRef.current?.close(),
              "aria-label": closeLabel,
              className: "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rim bg-canvas-subtle/50 text-ink-muted transition-colors hover:text-ink shrink-0",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-4 w-4" })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 overflow-y-auto px-5 py-5 sm:px-6", children }),
        footerSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-wrap items-center justify-end gap-2.5 border-t border-rim bg-canvas/50 px-5 py-3.5 sm:px-6", children: footerSlot })
      ]
    }
  );
}
function ContactIcon({
  kind
}) {
  switch (kind) {
    case "github":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Code2, { className: "h-3.5 w-3.5 text-accent shrink-0" });
    case "linkedin":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Briefcase, { className: "h-3.5 w-3.5 text-accent shrink-0" });
    case "email":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Mail, { className: "h-3.5 w-3.5 text-accent shrink-0" });
    case "rss":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Rss, { className: "h-3.5 w-3.5 text-accent shrink-0" });
    default:
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Globe, { className: "h-3.5 w-3.5 text-accent shrink-0" });
  }
}
function PrivacyModal({
  open,
  notice,
  onClose
}) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    ModalDialogShell,
    {
      open,
      onClose,
      kicker: notice.modalKicker,
      title: notice.modalTitle,
      description: notice.modalIntro,
      closeLabel: notice.closeLabel,
      maxWidthClass: "max-w-xl",
      footerSlot: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex w-full flex-wrap items-center justify-between gap-3", children: [
        notice.fullPageHref ? /* @__PURE__ */ jsxRuntime.jsxs(
          AppLink_default,
          {
            href: notice.fullPageHref,
            onClick: onClose,
            className: "inline-flex items-center gap-1 text-xs font-medium text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap",
            children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: notice.fullPageLabel || notice.triggerLabel }),
              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5 text-accent" })
            ]
          }
        ) : /* @__PURE__ */ jsxRuntime.jsx("span", {}),
        /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            onClick: onClose,
            className: "rounded-full bg-ink px-5 py-2 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap",
            children: notice.closeLabel
          }
        )
      ] }),
      children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: "space-y-4", children: notice.sections.map((sec) => /* @__PURE__ */ jsxRuntime.jsxs(
        "section",
        {
          className: "rounded-xl border border-rim bg-canvas-subtle/50 p-4 shadow-none sm:p-5",
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "break-keep text-xs font-semibold text-ink sm:text-sm", children: sec.title }),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1.5 text-xs leading-relaxed text-ink-secondary", children: sec.body })
          ]
        },
        sec.title
      )) })
    }
  );
}
function SiteFooter({
  brandName,
  brandHref = "/",
  ethosLines,
  contactLinks = [],
  sitemapGroups,
  copyrightText,
  citationNote,
  topButtonLabel = "Top",
  topButtonAriaLabel = "Back to top",
  onScrollTop,
  onHoverHref,
  privacyNotice,
  colophonLinks = [],
  businessInfo,
  containedPreview = false
}) {
  const [privacyOpen, setPrivacyOpen] = React12.useState(false);
  const handleTop = () => {
    if (onScrollTop) {
      onScrollTop();
      return;
    }
    if (typeof window !== "undefined") {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    }
  };
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      "footer",
      {
        className: `${containedPreview ? "rounded-2xl border border-rim bg-canvas-subtle/45 py-10" : "border-t border-rim bg-canvas-subtle/45 pt-14 pb-16"} text-ink-secondary`,
        children: /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: containedPreview ? "w-full px-5 sm:px-8" : "mx-auto w-full max-w-6xl px-4 sm:px-6",
            children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: containedPreview ? "" : "px-4 sm:px-6", children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "grid grid-cols-1 gap-10 lg:grid-cols-12", children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "lg:col-span-5", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    AppLink_default,
                    {
                      href: brandHref,
                      onHoverHref,
                      className: "inline-block font-serif text-xl font-semibold tracking-tight text-ink transition-opacity hover:opacity-80",
                      children: brandName
                    }
                  ),
                  ethosLines.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-3 max-w-sm break-keep text-xs leading-[1.85] text-ink-secondary sm:text-[13px]", children: ethosLines.map((line, idx) => /* @__PURE__ */ jsxRuntime.jsxs(React12__default.default.Fragment, { children: [
                    idx > 0 && /* @__PURE__ */ jsxRuntime.jsx("br", {}),
                    line
                  ] }, idx)) }),
                  contactLinks.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-5 flex flex-wrap items-center gap-2", children: contactLinks.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
                    "a",
                    {
                      href: item.href,
                      target: item.external ? "_blank" : void 0,
                      rel: item.external ? "noopener noreferrer" : void 0,
                      title: item.ariaLabel || item.label,
                      "aria-label": item.ariaLabel || item.label,
                      className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-rim bg-canvas-subtle/50 px-3 text-xs text-ink-secondary shadow-none transition-colors hover:border-accent hover:text-ink whitespace-nowrap",
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(ContactIcon, { kind: item.icon }),
                        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px]", children: item.label })
                      ]
                    },
                    item.id
                  )) })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "grid grid-cols-1 gap-8 sm:grid-cols-2 lg:col-span-7", children: sitemapGroups.map((group) => /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs font-semibold text-ink", children: group.heading }),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "ul",
                    {
                      className: group.twoColumnGrid ? "mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs" : "mt-3.5 space-y-2.5 text-xs",
                      children: group.items.map((item) => /* @__PURE__ */ jsxRuntime.jsx(
                        "li",
                        {
                          className: item.spanTwoColumns ? "col-span-2" : void 0,
                          children: item.onClick ? /* @__PURE__ */ jsxRuntime.jsxs(
                            "button",
                            {
                              type: "button",
                              onClick: item.onClick,
                              className: "inline-flex items-center gap-1.5 text-ink-secondary transition-colors hover:text-ink whitespace-nowrap",
                              children: [
                                item.isSearchTrigger && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: "h-3 w-3 text-accent" }),
                                /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.label })
                              ]
                            }
                          ) : /* @__PURE__ */ jsxRuntime.jsx(
                            AppLink_default,
                            {
                              href: item.href || "#",
                              onHoverHref,
                              className: item.emphasized ? "font-medium text-ink transition-colors hover:text-accent" : "text-ink-secondary transition-colors hover:text-ink",
                              children: item.label
                            }
                          )
                        },
                        item.label
                      ))
                    }
                  )
                ] }, group.heading)) })
              ] }),
              businessInfo && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-10 border-t border-rim pt-6 text-xs text-ink-muted", children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-x-3 gap-y-1.5", children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-semibold text-ink-secondary", children: businessInfo.companyName }),
                businessInfo.representative && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: businessInfo.representative })
                ] }),
                businessInfo.registrationNumber && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono tabular-nums", children: businessInfo.registrationNumber })
                ] }),
                businessInfo.ecommerceLicenseNumber && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: businessInfo.ecommerceLicenseNumber })
                ] }),
                businessInfo.address && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: businessInfo.address })
                ] }),
                businessInfo.supportEmail && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: businessInfo.supportEmail })
                ] }),
                businessInfo.termsHref && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    AppLink_default,
                    {
                      href: businessInfo.termsHref,
                      onHoverHref,
                      className: "underline hover:text-ink",
                      children: businessInfo.termsLabel || "Terms of Service"
                    }
                  )
                ] })
              ] }) }),
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-10 flex flex-col items-start justify-between gap-4 border-t border-rim pt-6 text-xs text-ink-muted sm:flex-row sm:items-center", children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-x-2 gap-y-1", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-ink-secondary tabular-nums", children: copyrightText }),
                  citationNote && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "hidden sm:inline", children: "\xB7" }),
                    /* @__PURE__ */ jsxRuntime.jsx("span", { children: citationNote })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-3 sm:gap-3.5 shrink-0", children: [
                  colophonLinks.map((link) => /* @__PURE__ */ jsxRuntime.jsxs(React12__default.default.Fragment, { children: [
                    link.external ? /* @__PURE__ */ jsxRuntime.jsx(
                      "a",
                      {
                        href: link.href,
                        target: "_blank",
                        rel: "noopener noreferrer",
                        className: "font-mono text-[11px] text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
                        children: link.label
                      }
                    ) : /* @__PURE__ */ jsxRuntime.jsx(
                      AppLink_default,
                      {
                        href: link.href,
                        onHoverHref,
                        className: "font-mono text-[11px] text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
                        children: link.label
                      }
                    ),
                    /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "text-rim", children: "\xB7" })
                  ] }, link.id)),
                  privacyNotice && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntime.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => setPrivacyOpen(true),
                        className: "text-xs font-medium text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
                        children: privacyNotice.triggerLabel
                      }
                    ),
                    privacyNotice.fullPageHref && /* @__PURE__ */ jsxRuntime.jsxs(
                      AppLink_default,
                      {
                        href: privacyNotice.fullPageHref,
                        onHoverHref,
                        className: "inline-flex items-center gap-0.5 font-mono text-[11px] text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
                        children: [
                          /* @__PURE__ */ jsxRuntime.jsx("span", { children: privacyNotice.fullPageLabel || "Page" }),
                          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 text-accent" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "text-rim", children: "|" })
                  ] }),
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: handleTop,
                      "aria-label": topButtonAriaLabel,
                      className: "inline-flex items-center gap-1 rounded-full border border-rim bg-canvas-subtle/50 px-3 py-1 font-mono text-[11px] font-medium text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap shrink-0",
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUp, { className: "h-3 w-3 text-accent" }),
                        /* @__PURE__ */ jsxRuntime.jsx("span", { children: topButtonLabel })
                      ]
                    }
                  )
                ] })
              ] })
            ] })
          }
        )
      }
    ),
    privacyNotice && /* @__PURE__ */ jsxRuntime.jsx(
      PrivacyModal,
      {
        open: privacyOpen,
        notice: privacyNotice,
        onClose: () => setPrivacyOpen(false)
      }
    )
  ] });
}
var activeModalScrollLocks = 0;
var previousBodyOverflow = "";
function acquireBodyScrollLock() {
  if (typeof document === "undefined") return;
  if (activeModalScrollLocks === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  activeModalScrollLocks += 1;
}
function releaseBodyScrollLock() {
  if (typeof document === "undefined") return;
  if (activeModalScrollLocks <= 0) return;
  activeModalScrollLocks -= 1;
  if (activeModalScrollLocks === 0) {
    document.body.style.overflow = previousBodyOverflow;
  }
}
var FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])'
].join(", ");
function getActiveDialogRoot(explicitRef) {
  if (explicitRef?.current) return explicitRef.current;
  if (typeof document === "undefined") return null;
  const dialogs = document.querySelectorAll('[role="dialog"]');
  return dialogs.length > 0 ? dialogs[dialogs.length - 1] : null;
}
function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(FOCUSABLE_SELECTOR)
  ).filter(
    (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true" && el.offsetParent !== null
  );
}
function useModalDialogHygiene(isOpen, onClose, containerRef) {
  const onCloseRef = React12.useRef(onClose);
  const triggerElementRef = React12.useRef(null);
  React12.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  React12.useEffect(() => {
    if (!isOpen) return;
    triggerElementRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    acquireBodyScrollLock();
    const rafId = window.requestAnimationFrame(() => {
      const dialogRoot = getActiveDialogRoot(containerRef);
      if (!dialogRoot) return;
      if (document.activeElement instanceof HTMLElement && dialogRoot.contains(document.activeElement)) {
        return;
      }
      const focusables = getFocusableElements(dialogRoot);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      }
    });
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key === "Tab") {
        const dialogRoot = getActiveDialogRoot(containerRef);
        if (!dialogRoot) return;
        const focusables = getFocusableElements(dialogRoot);
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (!active || active === first || !dialogRoot.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogRoot.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      releaseBodyScrollLock();
      const triggerEl = triggerElementRef.current;
      triggerElementRef.current = null;
      if (triggerEl && typeof triggerEl.focus === "function" && triggerEl.isConnected) {
        window.requestAnimationFrame(() => {
          triggerEl.focus({ preventScroll: true });
        });
      }
    };
  }, [isOpen, containerRef]);
}
var VARIANT_CLASSES = {
  primary: "bg-ink text-canvas border border-transparent hover:opacity-90 active:opacity-85",
  secondary: "border border-rim bg-surface text-ink hover:border-accent/60 hover:bg-surface-elevated",
  ghost: "border border-transparent bg-transparent text-ink-secondary hover:bg-surface hover:text-ink",
  glass: "border border-rim bg-surface/90 text-ink shadow-elevation backdrop-blur-xl hover:border-accent hover:bg-surface-elevated",
  accent: "border border-accent/40 bg-accent-soft text-accent hover:border-accent hover:bg-accent-soft/80"
};
var SIZE_CLASSES = {
  sm: "min-h-8 px-3 py-1.5 text-xs gap-1.5",
  md: "min-h-10 px-4 py-2 text-xs gap-2",
  lg: "min-h-11 px-6 py-2.5 text-sm gap-2.5"
};
function ActionButton({
  children,
  variant = "primary",
  size = "md",
  shape = "rounded",
  href,
  external = false,
  onHoverHref,
  type = "button",
  disabled = false,
  loading = false,
  leadingIcon,
  trailingIcon,
  fullWidth = false,
  ariaLabel,
  categoryTone,
  onClick,
  className = ""
}) {
  const radiusClass = shape === "pill" ? "rounded-full" : "rounded-xl";
  const isDisabled = disabled || loading;
  const sharedClass = [
    "inline-flex items-center justify-center font-medium transition-colors whitespace-nowrap shrink-0",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
    "disabled:pointer-events-none disabled:opacity-45",
    radiusClass,
    SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    fullWidth ? "w-full" : "",
    isDisabled ? "pointer-events-none opacity-45" : "",
    className
  ].filter(Boolean).join(" ");
  const content = /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    loading ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Loader2, { className: "h-3.5 w-3.5 animate-spin shrink-0" }) : leadingIcon && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex shrink-0", children: leadingIcon }),
    /* @__PURE__ */ jsxRuntime.jsx("span", { children }),
    !loading && trailingIcon && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex shrink-0", children: trailingIcon })
  ] });
  if (href && !isDisabled) {
    if (external) {
      return /* @__PURE__ */ jsxRuntime.jsx(
        "a",
        {
          href,
          target: "_blank",
          rel: "noopener noreferrer",
          "aria-label": ariaLabel,
          "data-category": categoryTone,
          onClick,
          className: sharedClass,
          children: content
        }
      );
    }
    return /* @__PURE__ */ jsxRuntime.jsx(
      AppLink_default,
      {
        href,
        onHoverHref,
        "aria-label": ariaLabel,
        "data-category": categoryTone,
        onClick,
        className: sharedClass,
        children: content
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsx(
    "button",
    {
      type,
      disabled: isDisabled,
      "aria-label": ariaLabel,
      "data-category": categoryTone,
      onClick,
      className: sharedClass,
      children: content
    }
  );
}
function SegmentedControl({
  options,
  value,
  onChange,
  ariaLabel,
  size = "md",
  tone = "ink",
  scrollable = true,
  className = ""
}) {
  const itemSizeClass = size === "sm" ? "min-h-8 px-2.5 py-1 text-xs" : "min-h-9 px-3.5 py-1.5 text-xs";
  const getActiveClass = (hasCategory) => {
    if (tone === "category" || hasCategory) {
      return "border border-category/50 bg-category-soft text-category";
    }
    if (tone === "accent") {
      return "border border-accent/50 bg-accent-soft text-accent";
    }
    return "border border-transparent bg-ink text-canvas";
  };
  const enabledOptions = options.filter((opt) => !opt.disabled);
  const handleGroupKeyDown = (e) => {
    if (enabledOptions.length <= 1) return;
    const currentIdx = enabledOptions.findIndex((opt) => opt.value === value);
    let nextIdx = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (currentIdx + 1) % enabledOptions.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (currentIdx - 1 + enabledOptions.length) % enabledOptions.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = enabledOptions.length - 1;
    }
    if (nextIdx >= 0) {
      e.preventDefault();
      const nextOpt = enabledOptions[nextIdx];
      onChange(nextOpt.value);
      const nextButton = e.currentTarget.querySelector(
        `[data-segment-value="${CSS.escape(nextOpt.value)}"]`
      );
      nextButton?.focus();
      nextButton?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };
  return /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      role: "radiogroup",
      "aria-label": ariaLabel,
      onKeyDown: handleGroupKeyDown,
      className: `inline-flex max-w-full items-center gap-1 rounded-xl border border-rim bg-surface p-1 ${scrollable ? "nb-no-scrollbar overflow-x-auto" : "flex-wrap"} ${className}`,
      children: options.map((opt) => {
        const isActive = opt.value === value;
        return /* @__PURE__ */ jsxRuntime.jsxs(
          "button",
          {
            type: "button",
            role: "radio",
            disabled: opt.disabled,
            "aria-checked": isActive,
            tabIndex: isActive ? 0 : -1,
            "data-segment-value": opt.value,
            "data-category": opt.categoryTone,
            onClick: (e) => {
              onChange(opt.value);
              e.currentTarget.scrollIntoView({
                block: "nearest",
                inline: "nearest"
              });
            },
            className: `inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/55 disabled:pointer-events-none disabled:opacity-40 ${itemSizeClass} ${isActive ? getActiveClass(Boolean(opt.categoryTone && tone === "category")) : "border border-transparent text-ink-secondary hover:bg-surface-elevated hover:text-ink"}`,
            children: [
              opt.icon && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex shrink-0", children: opt.icon }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: opt.label }),
              opt.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx(
                "span",
                {
                  className: `font-mono text-[11px] tabular-nums ${isActive ? "opacity-85" : "text-ink-muted"}`,
                  children: opt.count
                }
              )
            ]
          },
          opt.value
        );
      })
    }
  );
}
function FilterChipBar({
  label,
  options,
  selectedIds,
  onToggle,
  onClearAll,
  allLabel,
  clearLabel = "Reset",
  collapseThreshold = 16,
  visibleWhenCollapsed = 12,
  expandLabel = (total) => `+ Show all (${total})`,
  collapseLabel = "Show less",
  tone = "accent",
  className = ""
}) {
  const [expanded, setExpanded] = React12.useState(false);
  if (options.length === 0) return null;
  const canCollapse = options.length > collapseThreshold;
  const visibleOptions = canCollapse && !expanded ? options.filter(
    (opt, idx) => idx < visibleWhenCollapsed || selectedIds.includes(opt.id)
  ) : options;
  const activeChipClass = tone === "category" ? "border-category bg-category-soft font-semibold text-category" : tone === "ink" ? "border-ink bg-ink font-medium text-canvas" : "border-accent bg-accent-soft font-semibold text-accent";
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: `flex flex-wrap items-center gap-2 ${className}`, children: [
    label && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "mr-1 font-mono text-xs text-ink-muted whitespace-nowrap", children: label }),
    allLabel && onClearAll && /* @__PURE__ */ jsxRuntime.jsx(
      "button",
      {
        type: "button",
        onClick: onClearAll,
        "aria-pressed": selectedIds.length === 0,
        className: `inline-flex min-h-8 items-center rounded-lg border px-3 py-1 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${selectedIds.length === 0 ? activeChipClass : "border-rim bg-surface text-ink-secondary hover:border-accent/50 hover:text-ink"}`,
        children: allLabel
      }
    ),
    visibleOptions.map((opt) => {
      const isSelected = selectedIds.includes(opt.id);
      return /* @__PURE__ */ jsxRuntime.jsxs(
        "button",
        {
          type: "button",
          "data-category": opt.categoryTone,
          "aria-pressed": isSelected,
          onClick: () => onToggle(opt.id),
          className: `inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${isSelected ? activeChipClass : "border-rim bg-surface text-ink-secondary hover:border-accent/50 hover:text-ink"}`,
          children: [
            /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
              opt.prefix ?? "",
              opt.label
            ] }),
            opt.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx(
              "span",
              {
                className: `text-[11px] tabular-nums ${isSelected ? "opacity-85" : "text-ink-muted"}`,
                children: opt.count
              }
            )
          ]
        },
        opt.id
      );
    }),
    canCollapse && /* @__PURE__ */ jsxRuntime.jsxs(
      "button",
      {
        type: "button",
        onClick: () => setExpanded((prev) => !prev),
        "aria-expanded": expanded,
        className: "inline-flex min-h-8 items-center gap-1 rounded-lg border border-dashed border-rim bg-canvas-subtle/40 px-2.5 py-1 font-mono text-xs text-ink-secondary transition-colors hover:border-accent hover:text-ink whitespace-nowrap shrink-0",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: expanded ? collapseLabel : expandLabel(options.length) }),
          /* @__PURE__ */ jsxRuntime.jsx(
            lucideReact.ChevronDown,
            {
              className: `h-3 w-3 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`
            }
          )
        ]
      }
    ),
    selectedIds.length > 0 && onClearAll && !allLabel && /* @__PURE__ */ jsxRuntime.jsxs(
      "button",
      {
        type: "button",
        onClick: onClearAll,
        className: "inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-xs text-ink-muted transition-colors hover:bg-surface hover:text-ink whitespace-nowrap shrink-0",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-3 w-3" }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: clearLabel })
        ]
      }
    )
  ] });
}
function SearchFilterInput({
  value,
  onChange,
  placeholder = "Search...",
  ariaLabel,
  clearLabel = "Clear search",
  resultCountBadge,
  shortcutHint,
  size = "md",
  className = ""
}) {
  const heightClass = size === "sm" ? "min-h-9 py-1.5" : "min-h-10 py-2";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "search",
    {
      className: `relative flex items-center gap-2 rounded-xl border border-rim bg-surface px-3.5 transition-colors focus-within:border-accent ${heightClass} ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: "h-3.5 w-3.5 text-ink-muted shrink-0" }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "input",
          {
            type: "search",
            value,
            "aria-label": ariaLabel || placeholder,
            placeholder,
            autoCorrect: "off",
            autoCapitalize: "none",
            spellCheck: false,
            onChange: (e) => onChange(e.target.value),
            className: "w-full min-w-0 bg-transparent text-base text-ink placeholder:text-ink-muted focus:outline-none sm:text-[13px] [&::-webkit-search-cancel-button]:hidden"
          }
        ),
        resultCountBadge !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] tabular-nums text-ink-muted whitespace-nowrap shrink-0", children: resultCountBadge }),
        value.length > 0 ? /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            onClick: () => onChange(""),
            "aria-label": clearLabel,
            className: "inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink shrink-0",
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-3.5 w-3.5" })
          }
        ) : shortcutHint && /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: "hidden rounded border border-rim bg-canvas-subtle/70 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-muted sm:inline-block shrink-0", children: shortcutHint })
      ]
    }
  );
}
function FieldShell({
  id,
  label,
  required,
  optionalLabel,
  hint,
  error,
  children,
  className = ""
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: `w-full space-y-1.5 ${className}`, children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-baseline justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntime.jsxs(
        "label",
        {
          htmlFor: id,
          className: "text-xs font-medium text-ink",
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: label }),
            required && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "ml-1 font-mono text-accent", children: "*" })
          ]
        }
      ),
      !required && optionalLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] text-ink-muted", children: optionalLabel })
    ] }),
    children,
    error ? /* @__PURE__ */ jsxRuntime.jsxs(
      "p",
      {
        id: `${id}-error`,
        role: "alert",
        className: "inline-flex items-center gap-1.5 text-xs font-medium text-ink",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertCircle, { className: "h-3.5 w-3.5 text-accent shrink-0" }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: error })
        ]
      }
    ) : hint && /* @__PURE__ */ jsxRuntime.jsx("p", { id: `${id}-hint`, className: "text-xs text-ink-muted", children: hint })
  ] });
}
function TextField({
  label,
  value,
  onChange,
  type = "text",
  name,
  placeholder,
  hint,
  error,
  required = false,
  optionalLabel,
  disabled = false,
  autoComplete,
  leadingAddon,
  trailingAddon,
  className = ""
}) {
  const autoId = React12.useId();
  const describedBy = error ? `${autoId}-error` : hint ? `${autoId}-hint` : void 0;
  const isIdentifierInput = type === "email" || type === "url" || type === "password";
  return /* @__PURE__ */ jsxRuntime.jsx(
    FieldShell,
    {
      id: autoId,
      label,
      required,
      optionalLabel,
      hint,
      error,
      className,
      children: /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          className: `flex min-h-11 items-center gap-2 rounded-xl border bg-surface px-3.5 py-2 transition-colors focus-within:border-accent sm:min-h-10 ${error ? "border-accent ring-1 ring-accent/35" : "border-rim"} ${disabled ? "opacity-50" : ""}`,
          children: [
            leadingAddon && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex text-xs text-ink-muted shrink-0", children: leadingAddon }),
            /* @__PURE__ */ jsxRuntime.jsx(
              "input",
              {
                id: autoId,
                name,
                type,
                value,
                required,
                disabled,
                autoComplete,
                autoCorrect: isIdentifierInput ? "off" : void 0,
                autoCapitalize: isIdentifierInput ? "none" : void 0,
                spellCheck: isIdentifierInput ? false : void 0,
                placeholder,
                "aria-invalid": Boolean(error),
                "aria-describedby": describedBy,
                onChange: (e) => onChange(e.target.value),
                className: "w-full min-w-0 bg-transparent text-base text-ink placeholder:text-ink-muted focus:outline-none sm:text-[13px]"
              }
            ),
            trailingAddon && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex font-mono text-xs text-ink-muted shrink-0", children: trailingAddon })
          ]
        }
      )
    }
  );
}
function TextareaField({
  label,
  value,
  onChange,
  name,
  rows = 4,
  maxLength,
  placeholder,
  hint,
  error,
  required = false,
  optionalLabel,
  disabled = false,
  className = ""
}) {
  const autoId = React12.useId();
  const describedBy = error ? `${autoId}-error` : hint ? `${autoId}-hint` : void 0;
  return /* @__PURE__ */ jsxRuntime.jsx(
    FieldShell,
    {
      id: autoId,
      label,
      required,
      optionalLabel,
      hint,
      error,
      className,
      children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "textarea",
          {
            id: autoId,
            name,
            rows,
            maxLength,
            value,
            required,
            disabled,
            placeholder,
            "aria-invalid": Boolean(error),
            "aria-describedby": describedBy,
            onChange: (e) => onChange(e.target.value),
            className: `w-full rounded-xl border bg-surface px-3.5 py-2.5 text-base leading-relaxed text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none sm:text-[13px] ${error ? "border-accent ring-1 ring-accent/35" : "border-rim"} ${disabled ? "opacity-50" : ""}`
          }
        ),
        maxLength !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "font-mono text-[11px] tabular-nums text-ink-muted", children: [
          value.length,
          " / ",
          maxLength
        ] }) })
      ] })
    }
  );
}
function SelectField({
  label,
  ariaLabel,
  options,
  value,
  onChange,
  hint,
  error,
  required = false,
  disabled = false,
  size = "md",
  className = ""
}) {
  const autoId = React12.useId();
  const heightClass = size === "sm" ? "min-h-9 py-1.5" : "min-h-10 py-2";
  const selectControl = /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative w-full", children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      "select",
      {
        id: autoId,
        value,
        required,
        disabled,
        "aria-label": !label ? ariaLabel : void 0,
        "aria-invalid": Boolean(error),
        onChange: (e) => onChange(e.target.value),
        className: `w-full appearance-none rounded-xl border bg-surface pr-9 pl-3.5 text-base font-medium text-ink transition-colors focus:border-accent focus:outline-none disabled:opacity-50 sm:text-[13px] ${heightClass} ${error ? "border-accent ring-1 ring-accent/35" : "border-rim"}`,
        children: options.map((opt) => /* @__PURE__ */ jsxRuntime.jsx("option", { value: opt.value, disabled: opt.disabled, children: opt.label }, opt.value))
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(
      lucideReact.ChevronDown,
      {
        "aria-hidden": "true",
        className: "pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
      }
    )
  ] });
  if (!label) {
    return /* @__PURE__ */ jsxRuntime.jsx("div", { className, children: selectControl });
  }
  return /* @__PURE__ */ jsxRuntime.jsx(
    FieldShell,
    {
      id: autoId,
      label,
      required,
      hint,
      error,
      className,
      children: selectControl
    }
  );
}
function SwitchToggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = ""
}) {
  const autoId = React12.useId();
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `flex items-center justify-between gap-4 rounded-xl border border-rim bg-canvas-subtle/40 px-4 py-3 ${disabled ? "opacity-50" : ""} ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "label",
            {
              htmlFor: autoId,
              className: "block cursor-pointer text-xs font-medium text-ink",
              children: label
            }
          ),
          description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-0.5 text-xs text-ink-secondary", children: description })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            id: autoId,
            type: "button",
            role: "switch",
            "aria-checked": checked,
            disabled,
            onClick: () => onChange(!checked),
            className: "group/sw inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
            children: /* @__PURE__ */ jsxRuntime.jsx(
              "span",
              {
                "aria-hidden": "true",
                className: `relative inline-flex h-6 w-11 items-center rounded-full border transition-colors ${checked ? "border-accent bg-accent" : "border-rim bg-surface-elevated"}`,
                children: /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: `inline-block h-4 w-4 rounded-full bg-canvas shadow-xs transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-1"}`
                  }
                )
              }
            )
          }
        )
      ]
    }
  );
}
function SectionSubNav({
  items,
  ariaLabel,
  trailingSlot,
  onHoverHref,
  className = ""
}) {
  if (items.length === 0) return null;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "nav",
    {
      "aria-label": ariaLabel,
      className: `mb-8 flex w-full flex-wrap items-center justify-between gap-3 border-b border-rim pb-5 sm:mb-10 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "nb-no-scrollbar nb-scroll-fade-right flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-rim bg-canvas-subtle/50 p-1.5 shadow-none", children: items.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
          AppLink_default,
          {
            href: item.href,
            onHoverHref,
            "data-category": item.categoryTone,
            "aria-current": item.active ? "page" : void 0,
            className: `inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${item.active ? "bg-ink text-canvas" : "text-ink-secondary hover:bg-surface hover:text-ink"}`,
            children: [
              item.icon && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex shrink-0", children: item.icon }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.label }),
              item.count !== void 0 && /* @__PURE__ */ jsxRuntime.jsx(
                "span",
                {
                  className: `font-mono text-[11px] tabular-nums ${item.active ? "opacity-80" : "text-ink-muted"}`,
                  children: item.count
                }
              )
            ]
          },
          item.id
        )) }),
        trailingSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "shrink-0", children: trailingSlot })
      ]
    }
  );
}
function buildPageTokens(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const tokens = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);
  if (windowStart > 2) {
    tokens.push("ellipsis-start");
  }
  for (let p = windowStart; p <= windowEnd; p += 1) {
    tokens.push(p);
  }
  if (windowEnd < totalPages - 1) {
    tokens.push("ellipsis-end");
  }
  tokens.push(totalPages);
  return tokens;
}
function PaginationNav({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  scrollTargetId,
  prevLabel = "Prev",
  nextLabel = "Next",
  rangeSummary,
  ariaLabel = "Pagination",
  className = ""
}) {
  const tokens = React12.useMemo(
    () => buildPageTokens(currentPage, totalPages),
    [currentPage, totalPages]
  );
  if (totalPages <= 1) return null;
  const goToPage = (nextPage) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === currentPage) return;
    onPageChange(clamped);
    if (scrollTargetId && typeof document !== "undefined") {
      const target = document.getElementById(scrollTargetId);
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 88;
        const reducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        window.scrollTo({
          top,
          behavior: reducedMotion ? "auto" : "smooth"
        });
      }
    }
  };
  const defaultSummary = rangeSummary ?? (totalItems !== void 0 && pageSize !== void 0 ? `${(currentPage - 1) * pageSize + 1}\u2013${Math.min(
    totalItems,
    currentPage * pageSize
  )} / ${totalItems}` : `${currentPage} / ${totalPages}`);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "nav",
    {
      "aria-label": ariaLabel,
      className: `flex flex-col items-center justify-between gap-4 border-t border-rim pt-8 sm:flex-row ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs tabular-nums text-ink-muted", children: defaultSummary }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              onClick: () => goToPage(currentPage - 1),
              disabled: currentPage <= 1,
              className: "inline-flex h-10 items-center gap-1.5 rounded-xl border border-rim bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-surface-elevated disabled:pointer-events-none disabled:opacity-40 whitespace-nowrap shrink-0",
              children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowLeft, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: prevLabel })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex items-center gap-1", children: tokens.map((token) => {
            if (typeof token !== "number") {
              return /* @__PURE__ */ jsxRuntime.jsx(
                "span",
                {
                  "aria-hidden": "true",
                  className: "inline-flex h-10 w-8 items-center justify-center font-mono text-xs text-ink-muted",
                  children: "\xB7\xB7\xB7"
                },
                token
              );
            }
            const isActive = token === currentPage;
            return /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                type: "button",
                onClick: () => goToPage(token),
                "aria-current": isActive ? "page" : void 0,
                className: `inline-flex h-10 min-w-10 items-center justify-center rounded-xl px-2.5 font-mono text-xs font-medium tabular-nums transition-colors ${isActive ? "bg-ink text-canvas" : "border border-rim bg-surface text-ink-secondary hover:bg-surface-elevated hover:text-ink"}`,
                children: token
              },
              token
            );
          }) }),
          /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              onClick: () => goToPage(currentPage + 1),
              disabled: currentPage >= totalPages,
              className: "inline-flex h-10 items-center gap-1.5 rounded-xl border border-rim bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-surface-elevated disabled:pointer-events-none disabled:opacity-40 whitespace-nowrap shrink-0",
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: nextLabel }),
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3.5 w-3.5" })
              ]
            }
          )
        ] })
      ]
    }
  );
}
function BreadcrumbTrail({
  items,
  ariaLabel = "Breadcrumb",
  trailingAction,
  onHoverHref,
  className = ""
}) {
  if (items.length === 0 && !trailingAction) return null;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("nav", { "aria-label": ariaLabel, children: /* @__PURE__ */ jsxRuntime.jsx("ol", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs", children: items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return /* @__PURE__ */ jsxRuntime.jsxs("li", { className: "inline-flex items-center gap-2", children: [
            idx > 0 && /* @__PURE__ */ jsxRuntime.jsx(
              lucideReact.ChevronRight,
              {
                "aria-hidden": "true",
                className: "h-3 w-3 text-ink-muted shrink-0"
              }
            ),
            item.href && !isLast ? /* @__PURE__ */ jsxRuntime.jsxs(
              AppLink_default,
              {
                href: item.href,
                onHoverHref,
                className: `inline-flex min-h-7 items-center gap-1.5 transition-colors hover:text-ink whitespace-nowrap ${item.isBackLink ? "font-medium text-accent" : "text-ink-secondary"}`,
                children: [
                  item.isBackLink && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowLeft, { className: "h-3.5 w-3.5 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.label }),
                  item.external && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 text-accent shrink-0" })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntime.jsx(
              "span",
              {
                "aria-current": isLast ? "page" : void 0,
                className: `whitespace-nowrap ${isLast ? "font-medium text-ink" : "text-ink-muted"}`,
                children: item.label
              }
            )
          ] }, item.id);
        }) }) }),
        trailingAction && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "shrink-0", children: trailingAction })
      ]
    }
  );
}
function AccordionGroup({
  items,
  allowMultiple = false,
  defaultOpenIds = [],
  className = ""
}) {
  const groupName = React12.useId();
  const containerRef = React12.useRef(null);
  const initializedRef = React12.useRef(false);
  React12.useEffect(() => {
    if (initializedRef.current || !containerRef.current) return;
    initializedRef.current = true;
    const defaultSet = new Set(defaultOpenIds);
    const nodes = containerRef.current.querySelectorAll(
      "details[data-accordion-id]"
    );
    nodes.forEach((node) => {
      const id = node.getAttribute("data-accordion-id");
      if (id && defaultSet.has(id)) {
        node.open = true;
      }
    });
  }, [defaultOpenIds]);
  React12.useEffect(() => {
    if (allowMultiple) return;
    if (typeof HTMLDetailsElement !== "undefined" && Object.hasOwn(HTMLDetailsElement.prototype, "name")) {
      return;
    }
    const container = containerRef.current;
    if (!container) return;
    const handleToggle = (event) => {
      const target = event.target;
      if (!(target instanceof HTMLDetailsElement) || !target.open) return;
      container.querySelectorAll("details[data-accordion-id]").forEach((other) => {
        if (other !== target) other.open = false;
      });
    };
    container.addEventListener("toggle", handleToggle, { capture: true });
    return () => {
      container.removeEventListener("toggle", handleToggle, { capture: true });
    };
  }, [allowMultiple]);
  if (items.length === 0) return null;
  return /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      ref: containerRef,
      className: `w-full divide-y divide-rim overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/50 shadow-none ${className}`,
      children: items.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
        "details",
        {
          "data-accordion-id": item.id,
          name: allowMultiple ? void 0 : groupName,
          className: "ds-accordion-item group w-full",
          children: [
            /* @__PURE__ */ jsxRuntime.jsxs("summary", { className: "flex min-h-12 w-full cursor-pointer list-none items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-surface/65 sm:px-6", children: [
              /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "min-w-0", children: [
                item.kicker && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "block font-mono text-[11px] font-medium text-accent", children: item.kicker }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "block break-keep font-serif text-sm font-semibold text-ink sm:text-base", children: item.title })
              ] }),
              /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "flex items-center gap-2.5 shrink-0", children: [
                item.metaBadge && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs tabular-nums text-ink-muted", children: item.metaBadge }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  lucideReact.ChevronDown,
                  {
                    "aria-hidden": "true",
                    className: "h-4 w-4 text-accent transition-transform duration-200 shrink-0 group-open:rotate-180"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "border-t border-rim/60 bg-canvas/45 px-5 py-4 text-xs leading-relaxed text-ink-secondary sm:px-6 sm:text-[13.5px]", children: item.content })
          ]
        },
        item.id
      ))
    }
  );
}
function DataSpecTable({
  title,
  metaRight,
  caption,
  columns,
  rows,
  getRowKey,
  emptyMessage = "No records available.",
  minWidthClass = "min-w-[560px]",
  className = ""
}) {
  const getAlignClass = (align) => align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `w-full overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/50 shadow-none ${className}`,
      children: [
        (title || metaRight) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-rim px-4 py-3 sm:px-5", children: [
          title && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs font-semibold text-ink", children: title }),
          metaRight && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "text-xs text-ink-muted", children: metaRight })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-full overflow-x-auto", children: /* @__PURE__ */ jsxRuntime.jsxs("table", { className: `w-full ${minWidthClass} text-left text-xs`, children: [
          caption && /* @__PURE__ */ jsxRuntime.jsx("caption", { className: "sr-only", children: caption }),
          /* @__PURE__ */ jsxRuntime.jsx("thead", { children: /* @__PURE__ */ jsxRuntime.jsx("tr", { className: "border-b border-rim bg-canvas/55 font-mono text-[11px] text-ink-muted", children: columns.map((col) => /* @__PURE__ */ jsxRuntime.jsx(
            "th",
            {
              scope: "col",
              className: `px-4 py-2.5 font-medium sm:px-5 ${getAlignClass(
                col.align
              )} whitespace-nowrap`,
              children: col.header
            },
            col.key
          )) }) }),
          /* @__PURE__ */ jsxRuntime.jsx("tbody", { className: "divide-y divide-rim", children: rows.length === 0 ? /* @__PURE__ */ jsxRuntime.jsx("tr", { children: /* @__PURE__ */ jsxRuntime.jsx(
            "td",
            {
              colSpan: columns.length,
              className: "px-5 py-8 text-center text-xs text-ink-muted",
              children: emptyMessage
            }
          ) }) : rows.map((row, rIdx) => /* @__PURE__ */ jsxRuntime.jsx(
            "tr",
            {
              className: "transition-colors hover:bg-surface/65",
              children: columns.map((col) => {
                const rawVal = row[col.key];
                return /* @__PURE__ */ jsxRuntime.jsx(
                  "td",
                  {
                    className: `px-4 py-2.5 leading-relaxed sm:px-5 ${getAlignClass(
                      col.align
                    )} ${col.mono || col.numeric ? "font-mono" : ""} ${col.numeric ? "tabular-nums" : ""} ${col.nowrap ? "whitespace-nowrap" : ""} text-ink-secondary`,
                    children: col.renderCell ? col.renderCell(row, rIdx) : rawVal !== void 0 && rawVal !== null ? String(rawVal) : "\u2014"
                  },
                  col.key
                );
              })
            },
            getRowKey(row, rIdx)
          )) })
        ] }) })
      ]
    }
  );
}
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
var SPAN_CLASSES = {
  4: "lg:col-span-4",
  6: "lg:col-span-6",
  8: "lg:col-span-8",
  12: "lg:col-span-12"
};
function BentoShowcaseGrid({
  items,
  className = ""
}) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      className: `grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12 ${className}`,
      children: items.map((item) => {
        const span = item.colSpan ?? 6;
        return /* @__PURE__ */ jsxRuntime.jsxs(
          "article",
          {
            "data-category": !item.categoryTone || item.categoryTone === "neutral" ? void 0 : item.categoryTone,
            className: `group relative flex flex-col justify-between rounded-2xl border border-rim bg-canvas-subtle/50 p-6 shadow-none transition-colors hover:border-category/50 hover:bg-surface-elevated/80 sm:p-7 ${SPAN_CLASSES[span]}`,
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs font-medium text-category", children: item.kicker }),
                  item.metricValue && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "font-mono text-xs font-semibold tabular-nums text-ink", children: [
                    item.metricLabel ? `${item.metricLabel} \xB7 ` : "",
                    item.metricValue
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-2.5 break-keep font-serif text-xl font-semibold leading-snug text-ink transition-colors group-hover:text-category sm:text-2xl", children: item.href ? /* @__PURE__ */ jsxRuntime.jsx(
                  AppLink_default,
                  {
                    href: item.href,
                    className: "after:absolute after:inset-0 after:z-10",
                    children: item.title
                  }
                ) : item.title }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2.5 text-sm leading-relaxed text-ink-secondary", children: item.description })
              ] }),
              (item.metaItems?.length || item.ctaLabel) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rim pt-4 text-xs", children: [
                item.metaItems && item.metaItems.length > 0 ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-ink-muted", children: item.metaItems.map((meta, idx) => /* @__PURE__ */ jsxRuntime.jsxs(React12__default.default.Fragment, { children: [
                  idx > 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: meta })
                ] }, `${meta}-${idx}`)) }) : /* @__PURE__ */ jsxRuntime.jsx("span", {}),
                item.ctaLabel && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1 font-mono font-medium text-category whitespace-nowrap", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.ctaLabel }),
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3.5 w-3.5 transition-transform group-hover:translate-x-1" })
                ] })
              ] })
            ]
          },
          item.id
        );
      })
    }
  );
}
function CapabilityMatrix({
  items,
  columns = 2,
  className = ""
}) {
  const handlePointerMove = React12.useCallback(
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
  const handlePointerLeave = React12.useCallback(
    (e) => {
      e.currentTarget.style.setProperty("--spot-x", "-400px");
      e.currentTarget.style.setProperty("--spot-y", "-400px");
    },
    []
  );
  const colClass = columns === 3 ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 md:grid-cols-2";
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: `grid gap-5 ${colClass} ${className}`, children: items.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
    "article",
    {
      onPointerMove: handlePointerMove,
      onPointerLeave: handlePointerLeave,
      className: "nb-skill-spotlight group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/50 p-6 shadow-none transition-colors hover:border-accent/50 sm:p-7",
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs font-semibold tabular-nums text-accent", children: item.indexLabel }),
            item.evidenceLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] tabular-nums text-ink-muted", children: item.evidenceLabel })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-2.5 break-keep font-serif text-xl font-semibold text-ink transition-colors group-hover:text-accent", children: item.href ? /* @__PURE__ */ jsxRuntime.jsx(
            AppLink_default,
            {
              href: item.href,
              className: "after:absolute after:inset-0 after:z-10",
              children: item.title
            }
          ) : item.title }),
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2 text-sm leading-relaxed text-ink-secondary", children: item.summary })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rim pt-4 text-xs", children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-ink-muted", children: item.stackItems.map((tech, idx) => /* @__PURE__ */ jsxRuntime.jsxs(React12__default.default.Fragment, { children: [
            idx > 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: tech })
          ] }, `${tech}-${idx}`)) }),
          item.ctaLabel && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1 font-mono font-medium text-accent whitespace-nowrap", children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.ctaLabel }),
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3.5 w-3.5 transition-transform group-hover:translate-x-1" })
          ] })
        ] })
      ]
    },
    item.id
  )) });
}
function ChronicleTimeline({
  items,
  className = ""
}) {
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: `relative space-y-6 ${className}`, children: items.map((item, idx) => {
    const isLast = idx === items.length - 1;
    return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative pl-8", children: [
      !isLast && /* @__PURE__ */ jsxRuntime.jsx(
        "span",
        {
          "aria-hidden": "true",
          className: "pointer-events-none absolute top-[26px] -bottom-[30px] left-[6.5px] w-px bg-rim"
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsx(
        "span",
        {
          "aria-hidden": "true",
          className: "absolute top-5 left-0 z-10 h-3.5 w-3.5 rounded-full border-2 border-accent bg-canvas"
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "rounded-2xl border border-rim bg-canvas-subtle/50 p-6 shadow-none", children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs text-ink-muted", children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono font-medium tabular-nums text-accent", children: item.period }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.context })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-1.5 break-keep font-serif text-xl font-semibold text-ink", children: item.role }),
        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2 text-sm leading-relaxed text-ink-secondary", children: item.summary }),
        item.highlights.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-ink-muted", children: item.highlights.map((hl, hIdx) => /* @__PURE__ */ jsxRuntime.jsxs(React12__default.default.Fragment, { children: [
          hIdx > 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: hl })
        ] }, `${hl}-${hIdx}`)) })
      ] })
    ] }, `${item.period}-${item.role}`);
  }) });
}
var SpatialTimeline = ChronicleTimeline;
function ChannelIcon({ kind }) {
  switch (kind) {
    case "email":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Mail, { className: "h-4 w-4 text-accent shrink-0" });
    case "phone":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Phone, { className: "h-4 w-4 text-accent shrink-0" });
    case "linkedin":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Briefcase, { className: "h-4 w-4 text-accent shrink-0" });
    case "github":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Code2, { className: "h-4 w-4 text-accent shrink-0" });
    default:
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Globe, { className: "h-4 w-4 text-accent shrink-0" });
  }
}
function ContactChannelsCard({
  kicker,
  heading,
  description,
  headerAction,
  channels,
  showPhone = true,
  copyLabel = "Copy",
  copiedLabel = "Copied",
  className = ""
}) {
  const [copiedId, setCopiedId] = React12.useState(null);
  const visibleChannels = showPhone ? channels : channels.filter((c) => c.icon !== "phone" && c.id !== "phone");
  const handleCopy = async (id, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => prev === id ? null : prev);
      }, 1800);
    } catch {
    }
  };
  const copiedChannel = copiedId ? visibleChannels.find((c) => c.id === copiedId) : void 0;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "section",
    {
      className: `rounded-2xl border border-rim bg-canvas-subtle/45 p-6 shadow-none sm:p-8 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-start justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
            kicker && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs text-accent", children: kicker }),
            /* @__PURE__ */ jsxRuntime.jsx(
              "h2",
              {
                className: `${kicker ? "mt-2" : ""} break-keep font-serif text-[clamp(1.35rem,2.4vw,1.65rem)] font-semibold text-ink`,
                children: heading
              }
            )
          ] }),
          headerAction && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "shrink-0", children: headerAction })
        ] }),
        description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm", children: description }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { role: "status", "aria-live": "polite", className: "sr-only", children: copiedChannel ? `${copiedChannel.label} ${copiedLabel}` : "" }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-6 divide-y divide-rim border-t border-rim", children: visibleChannels.map((ch) => {
          const isCopied = copiedId === ch.id;
          return /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: "flex flex-col justify-between gap-3 py-4 first:pt-4 last:pb-0 sm:flex-row sm:items-center",
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-w-0 items-start gap-3", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rim bg-canvas/80 shrink-0", children: /* @__PURE__ */ jsxRuntime.jsx(ChannelIcon, { kind: ch.icon }) }),
                  /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-[11px] text-ink-muted", children: ch.label }),
                    /* @__PURE__ */ jsxRuntime.jsxs(
                      "a",
                      {
                        href: ch.href,
                        target: ch.external ? "_blank" : void 0,
                        rel: ch.external ? "noopener noreferrer" : void 0,
                        className: "mt-0.5 inline-flex items-center gap-1 font-mono text-xs font-medium text-ink transition-colors hover:text-accent tabular-nums sm:text-[13px]",
                        children: [
                          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: ch.displayValue }),
                          ch.external && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5 text-accent shrink-0" })
                        ]
                      }
                    ),
                    ch.note && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-0.5 text-[11.5px] leading-relaxed text-ink-muted", children: ch.note })
                  ] })
                ] }),
                ch.copyValue && /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleCopy(ch.id, ch.copyValue),
                    className: "inline-flex min-h-9 items-center gap-1.5 self-start rounded-lg border border-rim bg-surface px-3 py-1.5 font-mono text-[11px] font-medium text-ink-secondary transition-colors hover:border-accent hover:text-ink sm:self-center whitespace-nowrap shrink-0",
                    children: isCopied ? /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Check, { className: "h-3 w-3 text-accent shrink-0" }),
                      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-ink", children: copiedLabel })
                    ] }) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Copy, { className: "h-3 w-3 shrink-0" }),
                      /* @__PURE__ */ jsxRuntime.jsx("span", { children: copyLabel })
                    ] })
                  }
                )
              ]
            },
            ch.id
          );
        }) })
      ]
    }
  );
}
function LinkKindIcon({ kind }) {
  switch (kind) {
    case "github":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Code2, { className: "h-3.5 w-3.5 shrink-0" });
    case "docs":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.BookOpen, { className: "h-3.5 w-3.5 shrink-0" });
    case "spec":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.FileText, { className: "h-3.5 w-3.5 shrink-0" });
    case "package":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Package, { className: "h-3.5 w-3.5 shrink-0" });
    default:
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ExternalLink, { className: "h-3.5 w-3.5 shrink-0" });
  }
}
function ExternalLinksBar({
  heading,
  links,
  className = ""
}) {
  if (!links || links.length === 0) return null;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: `flex flex-col justify-between gap-3 rounded-2xl border border-rim bg-canvas-subtle/50 p-4 shadow-none sm:flex-row sm:items-center sm:px-6 ${className}`,
      children: [
        heading && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs font-medium text-ink-muted", children: heading }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-wrap items-center gap-2.5", children: links.map((link) => /* @__PURE__ */ jsxRuntime.jsxs(
          "a",
          {
            href: link.href,
            target: "_blank",
            rel: "noopener noreferrer",
            className: `inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${link.primary ? "bg-ink text-canvas hover:opacity-90" : "border border-rim bg-surface text-ink hover:border-accent hover:text-accent"}`,
            children: [
              /* @__PURE__ */ jsxRuntime.jsx(LinkKindIcon, { kind: link.kind }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: link.label }),
              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5 opacity-80 shrink-0" })
            ]
          },
          link.id
        )) })
      ]
    }
  );
}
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
  const slotRef = React12.useRef(null);
  const [isActivated, setIsActivated] = React12.useState(
    () => typeof IntersectionObserver === "undefined"
  );
  React12.useEffect(() => {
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
  return /* @__PURE__ */ jsxRuntime.jsx(
    "aside",
    {
      ref: slotRef,
      "data-ds-block": "editorial-ad",
      "aria-label": ariaLabel,
      className: `flex ${geometryClass} w-full flex-col justify-between gap-3 rounded-2xl border border-rim bg-canvas-subtle/50 p-5 shadow-none ${className}`,
      children: isActivated ? /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: `flex items-center justify-between gap-2 font-mono text-[10px] tracking-wider ${tone === "sponsored" ? "text-ink-muted" : "text-accent"}`,
            children: /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex min-w-0 items-center gap-1.5 truncate", children: [
              tone === "house" && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Layers, { className: "h-3 w-3 shrink-0" }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: kicker })
            ] })
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            className: `flex ${isSidebar ? "flex-col items-start gap-3" : "flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"}`,
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "break-keep font-serif text-base font-semibold text-ink", children: title }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary", children: description })
              ] }),
              external ? /* @__PURE__ */ jsxRuntime.jsxs(
                "a",
                {
                  href: ctaHref,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  className: ctaClasses,
                  children: [
                    /* @__PURE__ */ jsxRuntime.jsx("span", { children: ctaLabel }),
                    /* @__PURE__ */ jsxRuntime.jsx(
                      lucideReact.ArrowUpRight,
                      {
                        className: `h-3.5 w-3.5 ${tone === "sponsored" ? "text-accent" : ""}`
                      }
                    )
                  ]
                }
              ) : /* @__PURE__ */ jsxRuntime.jsxs(AppLink_default, { href: ctaHref, className: ctaClasses, children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: ctaLabel }),
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5" })
              ] })
            ]
          }
        )
      ] }) : /* @__PURE__ */ jsxRuntime.jsx(
        "div",
        {
          "aria-hidden": "true",
          className: "flex h-full w-full items-center justify-between",
          children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[10px] text-ink-muted", children: kicker })
        }
      )
    }
  );
}
var DS_FACET_EVENT = "buenhyden:urlchange";
function subscribeFacetSearch(onChange) {
  if (typeof window === "undefined") return () => {
  };
  window.addEventListener("popstate", onChange);
  window.addEventListener(DS_FACET_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(DS_FACET_EVENT, onChange);
  };
}
function useUrlSyncedFacetState(defaults) {
  const pathname = navigation.usePathname();
  const nextSearchParams = navigation.useSearchParams();
  const liveSearch = React12.useSyncExternalStore(
    subscribeFacetSearch,
    () => typeof window === "undefined" ? null : window.location.search,
    () => null
  );
  const effectiveSearchString = liveSearch !== null ? liveSearch : nextSearchParams.toString();
  const state = React12.useMemo(() => {
    const sp = new URLSearchParams(effectiveSearchString);
    const next = { ...defaults };
    Object.keys(defaults).forEach((key) => {
      const raw = sp.get(String(key));
      if (raw !== null && raw !== "") {
        next[key] = typeof defaults[key] === "number" ? Number.isFinite(Number(raw)) ? Number(raw) : defaults[key] : raw;
      }
    });
    return next;
  }, [defaults, effectiveSearchString]);
  const updateFacets = React12.useCallback(
    (patch, resetPage = true) => {
      const sp = new URLSearchParams(effectiveSearchString);
      const merged = resetPage && !("page" in patch) ? { ...patch, page: 1 } : patch;
      Object.entries(merged).forEach(([k, v]) => {
        const defVal = defaults[k];
        if (v === void 0 || v === "" || v === "all" || v === "All" || v === defVal) {
          sp.delete(k);
        } else {
          sp.set(k, String(v));
        }
      });
      const qs = sp.toString();
      const nextUrl = `${pathname}${qs ? `?${qs}` : ""}`;
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", nextUrl);
        window.dispatchEvent(new Event(DS_FACET_EVENT));
      }
    },
    [defaults, effectiveSearchString, pathname]
  );
  const resetAllFacets = React12.useCallback(() => {
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", pathname);
      window.dispatchEvent(new Event(DS_FACET_EVENT));
    }
  }, [pathname]);
  return { state, updateFacets, resetAllFacets };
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
  const scrollContainerRef = React12.useRef(null);
  const prevBtnRef = React12.useRef(null);
  const nextBtnRef = React12.useRef(null);
  const [activeSlideIndex, setActiveSlideIndex] = React12.useState(0);
  const [scrollState, setScrollState] = React12.useState({ canPrev: false, canNext: items.length > 1 });
  const syncScrollBounds = React12.useCallback(() => {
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
  React12.useEffect(() => {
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
  const handleCardPointerMove = React12.useCallback(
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
  const handleCardPointerLeave = React12.useCallback(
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
function PhaseSeriesRoadmap({
  groups,
  onHoverHref,
  className = ""
}) {
  if (groups.length === 0) return null;
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: `w-full space-y-6 ${className}`, children: groups.map((group) => {
    const colClass = group.steps.length <= 2 ? "lg:grid-cols-2" : group.steps.length === 3 ? "lg:grid-cols-3" : "md:grid-cols-2 lg:grid-cols-4";
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "article",
      {
        "data-category": group.categoryTone,
        className: "w-full overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/50 shadow-none",
        children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col justify-between gap-3 border-b border-rim px-5 py-4 sm:flex-row sm:items-center sm:px-6", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
              (group.kicker || group.progressSummary) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2 font-mono text-xs text-accent", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Layers, { className: "h-3.5 w-3.5 shrink-0" }),
                group.kicker && /* @__PURE__ */ jsxRuntime.jsx("span", { children: group.kicker }),
                group.kicker && group.progressSummary && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "text-ink-muted", children: "\xB7" }),
                group.progressSummary && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "tabular-nums text-ink-muted", children: group.progressSummary })
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-1 break-keep font-serif text-lg font-semibold text-ink sm:text-xl", children: group.title }),
              group.subtitle && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs leading-relaxed text-ink-secondary", children: group.subtitle })
            ] }),
            group.primaryHref && group.primaryCtaLabel && /* @__PURE__ */ jsxRuntime.jsxs(
              AppLink_default,
              {
                href: group.primaryHref,
                onHoverHref,
                className: "inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-rim bg-surface px-3.5 py-1.5 font-mono text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap shrink-0",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: group.primaryCtaLabel }),
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5 text-accent shrink-0" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "div",
            {
              className: `grid grid-cols-1 divide-y divide-rim ${colClass} lg:divide-y-0 lg:divide-x`,
              children: group.steps.map((step) => {
                const hasEntries = step.entries.length > 0;
                return /* @__PURE__ */ jsxRuntime.jsx(
                  "div",
                  {
                    className: `flex flex-col justify-between p-5 ${hasEntries ? "bg-surface/35" : "bg-canvas/35 opacity-75"}`,
                    children: /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between gap-2 border-b border-rim/70 pb-2.5", children: [
                        /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "font-mono text-xs font-semibold tabular-nums text-accent", children: [
                          step.stepNumberLabel,
                          ". ",
                          step.phaseTitle
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] tabular-nums text-ink-muted", children: step.entries.length })
                      ] }),
                      hasEntries ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-3.5 space-y-3", children: step.entries.map((entry) => {
                        const body = /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                          (entry.code || entry.milestone) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-ink-muted tabular-nums", children: [
                            entry.code && /* @__PURE__ */ jsxRuntime.jsx("span", { children: entry.code }),
                            entry.code && entry.milestone && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                            entry.milestone && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-accent", children: entry.milestone })
                          ] }),
                          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 break-keep font-serif text-sm font-semibold leading-snug text-ink transition-colors group-hover/entry:text-accent", children: entry.title }),
                          entry.summary && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary", children: entry.summary }),
                          (entry.date || entry.metaRight) && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-2 flex items-center justify-between gap-2 font-mono text-[11px] text-ink-muted tabular-nums", children: [
                            /* @__PURE__ */ jsxRuntime.jsx("span", { children: entry.date ?? "" }),
                            entry.metaRight && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1 text-accent", children: [
                              /* @__PURE__ */ jsxRuntime.jsx("span", { children: entry.metaRight }),
                              entry.href && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3 w-3 shrink-0" })
                            ] })
                          ] })
                        ] });
                        return entry.href ? /* @__PURE__ */ jsxRuntime.jsx(
                          AppLink_default,
                          {
                            href: entry.href,
                            onHoverHref,
                            className: "group/entry block rounded-xl border border-transparent p-2 -mx-2 transition-colors hover:border-rim hover:bg-surface",
                            children: body
                          },
                          entry.id
                        ) : /* @__PURE__ */ jsxRuntime.jsx("div", { className: "py-1", children: body }, entry.id);
                      }) }) : /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-4 font-mono text-xs text-ink-muted", children: step.emptyPlaceholder ?? "Planned" })
                    ] })
                  },
                  step.id
                );
              })
            }
          )
        ]
      },
      group.id
    );
  }) });
}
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
  const [isExpanded, setIsExpanded] = React12.useState(false);
  const navRef = React12.useRef(null);
  const validSections = sections.filter((s) => hasText(s.heading));
  const totalCount = validSections.length;
  const rawActiveIdx = validSections.findIndex((s) => s.id === activeSectionId);
  const activeIdx = rawActiveIdx >= 0 ? rawActiveIdx : 0;
  const hasOverflow = totalCount > maxCollapsedItems;
  React12.useEffect(() => {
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
  const [copied, setCopied] = React12.useState(false);
  const preRef = React12.useRef(null);
  const [scrollShadows, setScrollShadows] = React12.useState({ left: false, right: false });
  const syncScrollShadows = React12.useCallback(() => {
    const el = preRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    const nextLeft = el.scrollLeft > 4;
    const nextRight = maxScrollLeft - el.scrollLeft > 4;
    setScrollShadows(
      (prev) => prev.left === nextLeft && prev.right === nextRight ? prev : { left: nextLeft, right: nextRight }
    );
  }, []);
  React12.useEffect(() => {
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
function HighlightedMatch({
  text,
  query
}) {
  const clean = query.trim().replace(/^#/, "");
  if (!clean) return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: text });
  const idx = text.toLowerCase().indexOf(clean.toLowerCase());
  if (idx === -1) return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: text });
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    text.slice(0, idx),
    /* @__PURE__ */ jsxRuntime.jsx("mark", { className: "rounded-xs bg-accent-soft px-0.5 text-ink", children: text.slice(idx, idx + clean.length) }),
    text.slice(idx + clean.length)
  ] });
}
function CommandPaletteModal({
  open,
  onClose,
  query,
  onQueryChange,
  items,
  groups,
  onSelectItem,
  allScopeLabel = "All",
  placeholder = "Search documents, commands, or tags...",
  resetLabel = "Reset",
  recentSearches = [],
  recentLabel = "Recent",
  clearRecentLabel = "Clear",
  onSelectRecent,
  onRemoveRecent,
  onClearRecent,
  noResultsTitle = (q) => `No results found for \u201C${q}\u201D`,
  noResultsHint = "Try a broader keyword or reset the active scope filter.",
  emptyRecoverySlot,
  footerLeftHint = "\u2191\u2193 Navigate \xB7 \u21B5 Open \xB7 ESC Close",
  footerRightSummary,
  ariaLabel = "Command Search Palette"
}) {
  const [activeScope, setActiveScope] = React12.useState("__all__");
  const [activeIndex, setActiveIndex] = React12.useState(0);
  const dialogRef = React12.useRef(null);
  const inputRef = React12.useRef(null);
  const resultsRef = React12.useRef(null);
  const onCloseRef = React12.useRef(onClose);
  React12.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  React12.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);
  React12.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = "";
      onCloseRef.current();
    };
    dialog.addEventListener("close", handleClose);
    const needsLightDismissFallback = typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype);
    if (!needsLightDismissFallback) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }
    let pressedOutside = false;
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    };
    const handlePointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);
  const filteredItems = React12.useMemo(
    () => activeScope === "__all__" ? items : items.filter((item) => item.groupId === activeScope),
    [activeScope, items]
  );
  const safeActiveIndex = filteredItems.length === 0 ? 0 : Math.min(activeIndex, filteredItems.length - 1);
  React12.useEffect(() => {
    if (!open || filteredItems.length === 0) return;
    const row = resultsRef.current?.querySelector(
      `[data-cmd-idx="${safeActiveIndex}"]`
    );
    row?.scrollIntoView({ block: "nearest" });
  }, [filteredItems.length, open, safeActiveIndex]);
  React12.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex(
          (prev) => filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex(
          (prev) => filteredItems.length === 0 ? 0 : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      } else if (e.key === "Enter" && filteredItems[safeActiveIndex]) {
        e.preventDefault();
        onSelectItem(filteredItems[safeActiveIndex]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filteredItems, onSelectItem, open, safeActiveIndex]);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "dialog",
    {
      ref: dialogRef,
      "data-ds-no-print": "true",
      "aria-label": ariaLabel,
      ...{ closedby: "any" },
      className: "ds-native-modal mx-auto mt-16 mb-auto max-h-[78vh] w-[calc(100%-2rem)] max-w-2xl flex-col overflow-hidden rounded-2xl border border-rim bg-surface/96 p-0 text-ink shadow-elevation backdrop-blur-2xl sm:mt-22 open:flex",
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-3 border-b border-rim px-5 py-4", children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: "h-4 w-4 text-accent shrink-0" }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "input",
            {
              ref: inputRef,
              type: "search",
              value: query,
              autoCorrect: "off",
              autoCapitalize: "none",
              spellCheck: false,
              onChange: (e) => {
                onQueryChange(e.target.value);
                setActiveIndex(0);
              },
              placeholder,
              className: "w-full bg-transparent text-base text-ink placeholder:text-ink-muted focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            }
          ),
          query && /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                onQueryChange("");
                setActiveIndex(0);
                inputRef.current?.focus();
              },
              className: "rounded-md px-2 py-1 text-xs text-ink-muted hover:bg-surface-elevated hover:text-ink whitespace-nowrap shrink-0",
              children: resetLabel
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              "aria-label": "Close command palette",
              className: "inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rim text-ink-muted hover:bg-surface-elevated hover:text-ink shrink-0",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-3.5 w-3.5" })
            }
          )
        ] }),
        !query.trim() && recentSearches.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-rim bg-canvas-subtle/30 px-4 py-2", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "mr-1 inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted whitespace-nowrap", children: [
              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Clock, { className: "h-3 w-3 text-accent shrink-0" }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: recentLabel })
            ] }),
            recentSearches.map((term) => /* @__PURE__ */ jsxRuntime.jsxs(
              "span",
              {
                className: "inline-flex items-center rounded-lg border border-rim bg-surface text-xs text-ink-secondary",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        onSelectRecent?.(term);
                        onQueryChange(term);
                        setActiveIndex(0);
                        inputRef.current?.focus();
                      },
                      className: "px-2.5 py-1 hover:text-ink whitespace-nowrap",
                      children: term
                    }
                  ),
                  onRemoveRecent && /* @__PURE__ */ jsxRuntime.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => onRemoveRecent(term),
                      "aria-label": `Remove ${term}`,
                      className: "border-l border-rim px-1.5 py-1 text-ink-muted hover:text-ink",
                      children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-3 w-3" })
                    }
                  )
                ]
              },
              term
            ))
          ] }),
          onClearRecent && /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: onClearRecent,
              className: "font-mono text-[11px] text-ink-muted hover:text-ink whitespace-nowrap shrink-0",
              children: clearRecentLabel
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "nb-no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-rim bg-canvas-subtle/45 px-4 py-2", children: [
          { id: "__all__", label: allScopeLabel, count: items.length },
          ...groups.map((g) => ({
            id: g.id,
            label: g.label,
            count: items.filter((i) => i.groupId === g.id).length
          }))
        ].map((tab) => {
          const isActive = activeScope === tab.id;
          return /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                setActiveScope(tab.id);
                setActiveIndex(0);
              },
              className: `inline-flex min-h-7 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${isActive ? "bg-ink text-canvas" : "text-ink-secondary hover:bg-surface-elevated hover:text-ink"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: tab.label }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: `font-mono text-[10.5px] tabular-nums ${isActive ? "opacity-80" : "text-ink-muted"}`,
                    children: tab.count
                  }
                )
              ]
            },
            tab.id
          );
        }) }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            ref: resultsRef,
            className: "flex-1 overflow-y-auto p-3 space-y-4",
            children: filteredItems.length === 0 ? /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "px-4 py-8 text-center space-y-5", children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-sm font-medium text-ink", children: noResultsTitle(query) }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs text-ink-muted", children: noResultsHint }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-4 flex justify-center", children: /* @__PURE__ */ jsxRuntime.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      onQueryChange("");
                      setActiveScope("__all__");
                      setActiveIndex(0);
                      inputRef.current?.focus();
                    },
                    className: "inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap",
                    children: [
                      /* @__PURE__ */ jsxRuntime.jsx(lucideReact.RotateCcw, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntime.jsx("span", { children: resetLabel })
                    ]
                  }
                ) })
              ] }),
              emptyRecoverySlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "border-t border-rim pt-5 text-left", children: emptyRecoverySlot })
            ] }) : groups.map((group) => {
              const groupRows = filteredItems.filter(
                (i) => i.groupId === group.id
              );
              if (groupRows.length === 0) return null;
              return /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "px-3 pb-1.5 font-mono text-[11px] font-medium tracking-wider text-ink-muted", children: group.label }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "space-y-1", children: groupRows.map((item) => {
                  const flatIdx = filteredItems.findIndex(
                    (r) => r.id === item.id
                  );
                  const isSelected = flatIdx === safeActiveIndex;
                  return /* @__PURE__ */ jsxRuntime.jsxs(
                    "button",
                    {
                      type: "button",
                      "data-cmd-idx": flatIdx,
                      onMouseEnter: () => setActiveIndex(flatIdx),
                      onClick: () => onSelectItem(item),
                      className: `flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${isSelected ? "bg-accent-soft text-ink" : "text-ink-secondary hover:bg-surface-elevated/70 hover:text-ink"}`,
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-w-0 items-center gap-3", children: [
                          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex text-accent shrink-0", children: item.icon ?? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.FileText, { className: "h-4 w-4" }) }),
                          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "truncate text-sm font-medium text-ink", children: /* @__PURE__ */ jsxRuntime.jsx(
                              HighlightedMatch,
                              {
                                text: item.title,
                                query
                              }
                            ) }),
                            item.subtitle && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "truncate text-xs text-ink-muted", children: /* @__PURE__ */ jsxRuntime.jsx(
                              HighlightedMatch,
                              {
                                text: item.subtitle,
                                query
                              }
                            ) })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
                          item.badge && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] tabular-nums text-ink-muted", children: item.badge }),
                          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5 text-ink-muted" })
                        ] })
                      ]
                    },
                    item.id
                  );
                }) })
              ] }, group.id);
            })
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-t border-rim bg-canvas/50 px-5 py-2.5 font-mono text-[11px] text-ink-muted", children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "hidden sm:inline", children: footerLeftHint }),
          footerRightSummary && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "tabular-nums", children: footerRightSummary })
        ] })
      ]
    }
  );
}

// design-system/search/weighted-locale-search.ts
var DEFAULT_SEARCH_WEIGHTS = {
  titleExact: 120,
  titlePrefix: 72,
  titleSubstring: 44,
  tagMatch: 38,
  subtitleMatch: 24,
  keywordMatch: 14,
  badgeMatch: 10
};
var TOKEN_SEPARATOR_RE = /[#·(),./:;\-_[\]{}|\\!?'"`~@#$%^&*+=<>]+/g;
function normalizeLocaleSearchText(text) {
  return text.normalize("NFKC").toLowerCase().trim();
}
function tokenizeLocaleQuery(rawText) {
  const normalized = normalizeLocaleSearchText(rawText).replace(
    TOKEN_SEPARATOR_RE,
    " "
  );
  if (!normalized) return [];
  const seen = /* @__PURE__ */ new Set();
  const tokens = [];
  for (const part of normalized.split(/\s+/)) {
    const clean = part.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    tokens.push(clean);
  }
  return tokens;
}
function createWeightedLocaleSearchIndex(items, locale = "ko") {
  const invertedTokens = /* @__PURE__ */ new Map();
  const entries = items.map((item, idx) => {
    const normTitle = normalizeLocaleSearchText(item.title);
    const normSubtitle = normalizeLocaleSearchText(item.subtitle ?? "");
    const normBadge = normalizeLocaleSearchText(item.badge ?? "");
    const normTags = normalizeLocaleSearchText((item.tags ?? []).join(" "));
    const normKeywords = normalizeLocaleSearchText(item.keywords ?? "");
    const haystack = [
      normTitle,
      normSubtitle,
      normTags,
      normKeywords,
      normBadge
    ].filter(Boolean).join(" ");
    const seenPrefixes = /* @__PURE__ */ new Set();
    const words = tokenizeLocaleQuery(haystack);
    for (const word of words) {
      const maxPrefixLen = Math.min(word.length, 12);
      const minPrefixLen = Math.min(2, word.length);
      for (let len = minPrefixLen; len <= maxPrefixLen; len += 1) {
        seenPrefixes.add(word.slice(0, len));
      }
      seenPrefixes.add(word);
    }
    for (const tok of seenPrefixes) {
      const bucket = invertedTokens.get(tok);
      if (bucket) {
        bucket.push(idx);
      } else {
        invertedTokens.set(tok, [idx]);
      }
    }
    return {
      item,
      normTitle,
      normSubtitle,
      normBadge,
      normTags,
      normKeywords,
      haystack
    };
  });
  return {
    locale,
    entries,
    invertedTokens
  };
}
function matchesScope(group, scope) {
  if (!scope || scope === "All") return true;
  if (Array.isArray(scope)) {
    return scope.includes(group);
  }
  return group === scope;
}
function scoreEntry(entry, normalizedQuery, tokens, weights) {
  let score = 0;
  if (entry.normTitle === normalizedQuery) {
    score += weights.titleExact;
  } else if (entry.normTitle.startsWith(normalizedQuery)) {
    score += weights.titlePrefix;
  } else if (entry.normTitle.includes(normalizedQuery)) {
    score += weights.titleSubstring;
  }
  for (const tok of tokens) {
    if (entry.normTitle === tok) {
      score += weights.titleExact * 0.5;
    } else if (entry.normTitle.startsWith(tok)) {
      score += weights.titlePrefix * 0.6;
    } else if (entry.normTitle.includes(tok)) {
      score += weights.titleSubstring * 0.6;
    }
    if (entry.normTags && entry.normTags.includes(tok)) {
      score += weights.tagMatch;
    }
    if (entry.normSubtitle && entry.normSubtitle.includes(tok)) {
      score += weights.subtitleMatch;
    }
    if (entry.normKeywords && entry.normKeywords.includes(tok)) {
      score += weights.keywordMatch;
    }
    if (entry.normBadge && entry.normBadge.includes(tok)) {
      score += weights.badgeMatch;
    }
  }
  return score;
}
function queryWeightedLocaleSearchIndex(index, rawQuery, options = {}) {
  const { scope = "All", limit, weights: weightOverrides } = options;
  const weights = {
    ...DEFAULT_SEARCH_WEIGHTS,
    ...weightOverrides
  };
  const normalizedQuery = normalizeLocaleSearchText(rawQuery);
  if (!normalizedQuery) {
    const base = index.entries.filter((entry) => matchesScope(entry.item.group, scope)).map((entry) => ({
      item: entry.item,
      score: 0,
      matchedTokens: []
    }));
    return typeof limit === "number" ? base.slice(0, limit) : base;
  }
  const tokens = tokenizeLocaleQuery(normalizedQuery);
  if (tokens.length === 0) {
    const fallback = index.entries.filter(
      (entry) => matchesScope(entry.item.group, scope) && entry.haystack.includes(normalizedQuery)
    ).map((entry) => ({
      item: entry.item,
      score: scoreEntry(entry, normalizedQuery, [normalizedQuery], weights),
      matchedTokens: [normalizedQuery]
    })).sort((a, b) => b.score - a.score);
    return typeof limit === "number" ? fallback.slice(0, limit) : fallback;
  }
  let candidateSet = null;
  for (const tok of tokens) {
    const hits = index.invertedTokens.get(tok);
    if (!hits) {
      candidateSet = null;
      break;
    }
    if (candidateSet === null) {
      candidateSet = new Set(hits);
    } else {
      const next = /* @__PURE__ */ new Set();
      for (const id of hits) {
        if (candidateSet.has(id)) next.add(id);
      }
      candidateSet = next;
    }
  }
  const candidates = candidateSet !== null ? Array.from(candidateSet).map((i) => index.entries[i]) : index.entries;
  const ranked = [];
  for (const entry of candidates) {
    if (!matchesScope(entry.item.group, scope)) continue;
    if (!tokens.every((tok) => entry.haystack.includes(tok))) continue;
    const score = scoreEntry(entry, normalizedQuery, tokens, weights);
    ranked.push({
      item: entry.item,
      score,
      matchedTokens: tokens
    });
  }
  ranked.sort((a, b) => b.score - a.score);
  return typeof limit === "number" ? ranked.slice(0, limit) : ranked;
}
function searchWeightedLocaleDocuments(index, rawQuery, options = {}) {
  return queryWeightedLocaleSearchIndex(index, rawQuery, options).map(
    (match) => match.item
  );
}

exports.AccordionGroup = AccordionGroup;
exports.ActionButton = ActionButton;
exports.AppLink = AppLink;
exports.BentoShowcaseGrid = BentoShowcaseGrid;
exports.BreadcrumbTrail = BreadcrumbTrail;
exports.CATEGORY_ACCENT_TOKENS = CATEGORY_ACCENT_TOKENS;
exports.CanonicalShell = CanonicalShell;
exports.CapabilityMatrix = CapabilityMatrix;
exports.ChronicleTimeline = ChronicleTimeline;
exports.CommandPaletteModal = CommandPaletteModal;
exports.ContactChannelsCard = ContactChannelsCard;
exports.DEFAULT_SEARCH_WEIGHTS = DEFAULT_SEARCH_WEIGHTS;
exports.DataSpecTable = DataSpecTable;
exports.DesignSystemThemeProvider = DesignSystemThemeProvider;
exports.DualLightingStagePlane = DualLightingStagePlane;
exports.DualModeFilmFilterDefs = DualModeFilmFilterDefs;
exports.DualThemeCodeBlock = DualThemeCodeBlock;
exports.EditorialAdSlot = EditorialAdSlot;
exports.EditorialCallout = EditorialCallout;
exports.EmptyStatePanel = EmptyStatePanel;
exports.ExternalLinksBar = ExternalLinksBar;
exports.FLUID_TYPOGRAPHY_SCALE = FLUID_TYPOGRAPHY_SCALE;
exports.FeedbackBanner = FeedbackBanner;
exports.FilterChipBar = FilterChipBar;
exports.FloatingToast = FloatingToast;
exports.HarmonizedMedia = HarmonizedMedia;
exports.LocaleSwitcher = LocaleSwitcher;
exports.MetadataSlipCard = MetadataSlipCard;
exports.ModalDialogShell = ModalDialogShell;
exports.OptimizedSystemDualLayer = OptimizedSystemDualLayer;
exports.OverlappingDeck = OverlappingDeck;
exports.PaginationNav = PaginationNav;
exports.PhaseSeriesRoadmap = PhaseSeriesRoadmap;
exports.PortalWindowCarousel = PortalWindowCarousel;
exports.PrevNextBridge = PrevNextBridge;
exports.SURFACE_ELEVATION_TIERS = SURFACE_ELEVATION_TIERS;
exports.ScalableToc = ScalableToc;
exports.SearchFilterInput = SearchFilterInput;
exports.SectionSubNav = SectionSubNav;
exports.SegmentedControl = SegmentedControl;
exports.SelectField = SelectField;
exports.SiteFooter = SiteFooter;
exports.SkeletonBlock = SkeletonBlock;
exports.SpatialSubStage = SpatialSubStage;
exports.SpatialTimeline = SpatialTimeline;
exports.SubpageParallaxStage = SubpageParallaxStage;
exports.SwitchToggle = SwitchToggle;
exports.THEME_SKIN_TOKENS = THEME_SKIN_TOKENS;
exports.TextField = TextField;
exports.TextareaField = TextareaField;
exports.UmbrellaFloatingNav = UmbrellaFloatingNav;
exports.UnifiedArchiveCard = UnifiedArchiveCard;
exports.UnifiedReaderDeck = UnifiedReaderDeck;
exports.WARM_OPPOSITE_THEME_EVENT = WARM_OPPOSITE_THEME_EVENT;
exports.WindowParallaxHero = WindowParallaxHero;
exports.buenhydenTailwindPreset = buenhydenTailwindPreset;
exports.createWeightedLocaleSearchIndex = createWeightedLocaleSearchIndex;
exports.normalizeLocaleSearchText = normalizeLocaleSearchText;
exports.queryWeightedLocaleSearchIndex = queryWeightedLocaleSearchIndex;
exports.searchWeightedLocaleDocuments = searchWeightedLocaleDocuments;
exports.tokenizeLocaleQuery = tokenizeLocaleQuery;
exports.useDesignSystemTheme = useDesignSystemTheme;
exports.useModalDialogHygiene = useModalDialogHygiene;
exports.useNanoParallax = useNanoParallax;
exports.useUrlSyncedFacetState = useUrlSyncedFacetState;
exports.warmOppositeThemeLayers = warmOppositeThemeLayers;
//# sourceMappingURL=index.cjs.map
//# sourceMappingURL=index.cjs.map