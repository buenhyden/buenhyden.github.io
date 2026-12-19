"use client";
'use strict';

var chunk3FQ4DVGX_cjs = require('./chunk-3FQ4DVGX.cjs');
var chunkHBBT2WL2_cjs = require('./chunk-HBBT2WL2.cjs');
var chunkBKEAMA4C_cjs = require('./chunk-BKEAMA4C.cjs');
var react = require('react');
var jsxRuntime = require('react/jsx-runtime');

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
  abstractVisual,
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
  chunkHBBT2WL2_cjs.useNanoParallax(trackRef, stageRef);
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
  const padClasses = containedPreview ? "px-4 pt-10 pb-10 sm:px-6 sm:pt-12 sm:pb-12" : "px-4 pt-32 pb-24 sm:px-6 sm:pt-32 sm:pb-26 lg:pb-28";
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
                          children: abstractVisual ? chunk3FQ4DVGX_cjs.renderAbstractVisualSlot(abstractVisual, {
                            parallaxDepth: true
                          }) : /* @__PURE__ */ jsxRuntime.jsx(
                            chunkBKEAMA4C_cjs.DualLightingStagePlane,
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
                              externalInViewport: inViewport,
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
                      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-3 max-w-3xl break-keep text-sm leading-relaxed text-ink-secondary [overflow-wrap:break-word] sm:mt-3.5 sm:text-base", children: description }),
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
//# sourceMappingURL=chunk-6MVBDRTN.cjs.map
