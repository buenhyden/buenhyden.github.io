"use client";
import { renderAbstractVisualSlot } from './chunk-OUOV47BG.js';
import { useNanoParallax } from './chunk-CYBYFJHI.js';
import { DualLightingStagePlane } from './chunk-PNV63IS5.js';
import React, { useRef, useState, useEffect } from 'react';
import { jsxs, Fragment, jsx } from 'react/jsx-runtime';

var DEFAULT_FOCAL_CLASS = "h-full w-full object-cover object-[70%_56%] md:object-[60%_center] lg:object-center";
function WindowParallaxHero({
  planes,
  abstractVisual,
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
  zTitleAlign = "center",
  lcpPriority = true,
  focalClassName,
  onIdleOppositeDecode,
  trackHeightClass = "h-[135svh] md:h-[165svh] lg:h-[185vh]",
  containedPreview = false,
  manualProgress = null
}) {
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const [inViewport, setInViewport] = useState(true);
  useNanoParallax(trackRef, stageRef);
  useEffect(() => {
    if (typeof manualProgress !== "number" || !stageRef.current) return;
    stageRef.current.style.setProperty(
      "--p",
      Math.min(1, Math.max(0, manualProgress)).toFixed(4)
    );
  }, [manualProgress]);
  useEffect(() => {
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
  const isApertureAligned = zTitleAlign === "aperture-right" || zTitleAlign === "aperture-left";
  const zTitlePositionClass = zTitleAlign === "aperture-right" ? "items-center text-center md:items-start md:pl-[61%] md:pr-[6%] md:text-left" : zTitleAlign === "aperture-left" ? "items-center text-center md:items-start md:pl-[6%] md:pr-[61%] md:text-left" : "items-center text-center";
  const zTitleInnerAlignClass = zTitleAlign === "center" ? "items-center" : "items-center md:items-start";
  const zTitleHeadingClass = isApertureAligned ? "max-w-[295px] lg:max-w-[305px] break-keep font-serif text-[clamp(1.45rem,min(2.6vw,4.6dvh),2.15rem)] font-semibold leading-[1.2] tracking-tight [text-wrap:balance]" : "max-w-3xl break-keep font-serif text-[clamp(2rem,min(5.6vw,8.8dvh),4.5rem)] font-semibold leading-[1.12] tracking-tight [text-wrap:balance]";
  const zTitleDescClass = isApertureAligned ? "mt-3 max-w-[295px] lg:max-w-[305px] break-keep text-xs leading-relaxed [overflow-wrap:break-word] sm:text-sm" : "mt-4 max-w-xl break-keep text-sm leading-relaxed [overflow-wrap:break-word] sm:text-base";
  const resolvePlaneImgClass = (plane) => {
    if (isOverscan16x9) return "h-full w-full object-cover";
    if (plane?.focalClassName) {
      return `h-full w-full object-cover ${plane.focalClassName}`;
    }
    if (focalClassName) {
      return `h-full w-full object-cover ${focalClassName}`;
    }
    return DEFAULT_FOCAL_CLASS;
  };
  const planeStack = abstractVisual ? /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(
      "div",
      {
        style: { willChange: gpuWillChange },
        className: "nb-parallax-layer nb-hero-plane-0 pointer-events-none absolute inset-0 z-0",
        children: renderAbstractVisualSlot(abstractVisual, { parallaxDepth: true })
      }
    ),
    isZSandwiched && /* @__PURE__ */ jsx(
      "div",
      {
        style: { willChange: panelWillChange },
        className: `nb-parallax-layer nb-hero-editorial-panel pointer-events-none absolute inset-0 z-[5] flex flex-col justify-center px-6 ${zTitlePositionClass}`,
        children: /* @__PURE__ */ jsxs("div", { className: `nb-z-title-halo flex flex-col ${zTitleInnerAlignClass}`, children: [
          /* @__PURE__ */ jsx("h1", { className: `${zTitleHeadingClass} text-ink`, children: title }),
          description && /* @__PURE__ */ jsx("p", { className: `${zTitleDescClass} text-ink-secondary`, children: description })
        ] })
      }
    )
  ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(
      "div",
      {
        style: { willChange: gpuWillChange },
        className: "nb-parallax-layer nb-hero-plane-0 pointer-events-none absolute inset-0 z-0",
        children: /* @__PURE__ */ jsx(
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
            externalInViewport: inViewport,
            enableParallaxGpu: inViewport,
            onIdleOppositeDecode,
            placeholderVariant: "hero-horizon",
            imgClassName: resolvePlaneImgClass(planes?.horizon)
          }
        )
      }
    ),
    isZSandwiched && /* @__PURE__ */ jsx(
      "div",
      {
        style: { willChange: panelWillChange },
        className: `nb-parallax-layer nb-hero-editorial-panel pointer-events-none absolute inset-0 z-[5] flex flex-col justify-center px-6 ${zTitlePositionClass}`,
        children: /* @__PURE__ */ jsxs("div", { className: `nb-z-title-halo flex flex-col ${zTitleInnerAlignClass}`, children: [
          /* @__PURE__ */ jsx("h1", { className: `${zTitleHeadingClass} text-[#FAF8F5]`, children: title }),
          description && /* @__PURE__ */ jsx("p", { className: `${zTitleDescClass} text-[#FAF8F5]/92`, children: description })
        ] })
      }
    ),
    /* @__PURE__ */ jsx(
      "div",
      {
        style: { willChange: gpuWillChange },
        className: "nb-parallax-layer nb-hero-plane-1 pointer-events-none absolute inset-0 z-10",
        children: /* @__PURE__ */ jsx(
          DualLightingStagePlane,
          {
            dayVariant: planes?.midplane?.dayVariant,
            nightVariant: planes?.midplane?.nightVariant,
            daySrc: planes?.midplane?.daySrc,
            nightSrc: planes?.midplane?.nightSrc,
            dayAlt: planes?.midplane?.dayAlt ?? "",
            nightAlt: planes?.midplane?.nightAlt ?? "",
            theme,
            sizes: "100vw",
            lcpPriority: false,
            eager: true,
            externalInViewport: inViewport,
            enableParallaxGpu: inViewport,
            onIdleOppositeDecode,
            placeholderVariant: "hero-window",
            imgClassName: resolvePlaneImgClass(planes?.midplane)
          }
        )
      }
    ),
    /* @__PURE__ */ jsx(
      "div",
      {
        style: { willChange: gpuWillChange },
        className: "nb-parallax-layer nb-hero-plane-2 pointer-events-none absolute inset-0 z-20",
        children: /* @__PURE__ */ jsx(
          DualLightingStagePlane,
          {
            dayVariant: planes?.foreground?.dayVariant,
            nightVariant: planes?.foreground?.nightVariant,
            daySrc: planes?.foreground?.daySrc,
            nightSrc: planes?.foreground?.nightSrc,
            dayAlt: planes?.foreground?.dayAlt ?? "",
            nightAlt: planes?.foreground?.nightAlt ?? "",
            theme,
            sizes: "100vw",
            lcpPriority: false,
            eager: true,
            externalInViewport: inViewport,
            enableParallaxGpu: inViewport,
            onIdleOppositeDecode,
            placeholderVariant: "hero-bokeh",
            imgClassName: resolvePlaneImgClass(planes?.foreground)
          }
        )
      }
    )
  ] });
  return /* @__PURE__ */ jsx(
    "div",
    {
      ref: trackRef,
      "data-ds-parallax-stage": "true",
      "data-ds-hero-track": containedPreview ? void 0 : "true",
      "data-ds-hero-framing": framing,
      className: outerClass,
      children: /* @__PURE__ */ jsxs("div", { ref: stageRef, className: innerClass, children: [
        isOverscan16x9 ? /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute top-1/2 left-1/2 aspect-video min-h-[108%] min-w-[108%] -translate-x-1/2 -translate-y-1/2", children: planeStack }) : planeStack,
        !isZSandwiched && /* @__PURE__ */ jsx(
          "div",
          {
            "aria-hidden": "true",
            className: "pointer-events-none absolute inset-0 z-20 max-md:bg-gradient-to-t max-md:from-canvas max-md:via-canvas/78 max-md:to-canvas/10 md:bg-gradient-to-r md:from-canvas/62 md:via-canvas/20 md:to-transparent"
          }
        ),
        !isZSandwiched ? /* @__PURE__ */ jsx(
          "div",
          {
            className: `relative z-30 mx-auto flex h-full w-full max-w-6xl items-end px-4 ${containedPreview ? "py-6 sm:px-6 md:items-center" : "pt-20 pb-16 sm:px-6 md:items-center md:pt-14 md:pb-0"}`,
            children: /* @__PURE__ */ jsxs(
              "div",
              {
                style: { willChange: panelWillChange },
                className: "nb-parallax-layer nb-hero-editorial-panel w-full max-w-xl rounded-2xl border border-rim bg-surface/84 p-5 shadow-elevation backdrop-blur-xl sm:p-8 lg:p-10",
                children: [
                  kicker && /* @__PURE__ */ jsx("p", { className: "font-mono text-xs font-medium tracking-wide text-accent", children: kicker }),
                  /* @__PURE__ */ jsx(
                    "h1",
                    {
                      className: `${kicker ? "mt-3 sm:mt-3.5" : ""} break-keep font-serif text-[clamp(1.65rem,min(3.6vw,5.2dvh),2.5rem)] font-semibold leading-[1.28] tracking-tight text-ink [text-wrap:balance]`,
                      children: title
                    }
                  ),
                  /* @__PURE__ */ jsx("p", { className: "mt-3.5 break-keep text-sm leading-[1.75] text-ink-secondary [overflow-wrap:break-word] sm:mt-4 sm:text-[15px]", children: description }),
                  metaItems && metaItems.length > 0 && /* @__PURE__ */ jsx("div", { className: "mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted sm:mt-4", children: metaItems.map((item, idx) => /* @__PURE__ */ jsxs(React.Fragment, { children: [
                    idx > 0 && /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                    /* @__PURE__ */ jsx("span", { children: item })
                  ] }, `${item}-${idx}`)) }),
                  actions && /* @__PURE__ */ jsx("div", { className: "mt-6 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3", children: actions })
                ]
              }
            )
          }
        ) : actions && /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute inset-x-0 bottom-8 z-30 flex justify-center px-4", children: /* @__PURE__ */ jsx("div", { className: "pointer-events-auto flex flex-wrap items-center justify-center gap-2.5", children: actions }) }),
        scrollCueText && /* @__PURE__ */ jsx(
          "div",
          {
            "aria-hidden": "true",
            className: `pointer-events-none absolute inset-x-0 z-30 flex justify-center ${containedPreview ? "bottom-4" : "bottom-5 md:bottom-24"}`,
            children: /* @__PURE__ */ jsxs(
              "div",
              {
                style: { willChange: panelWillChange },
                className: "nb-hero-scroll-cue inline-flex items-center gap-1.5 rounded-full border border-rim bg-surface/75 px-3.5 py-1 font-mono text-xs tracking-wide text-ink-secondary backdrop-blur-md",
                children: [
                  /* @__PURE__ */ jsx("span", { children: scrollCueText }),
                  scrollCueSubtext && /* @__PURE__ */ jsxs("span", { className: "hidden sm:inline", children: [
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

export { WindowParallaxHero };
//# sourceMappingURL=chunk-6OUR75OP.js.map
