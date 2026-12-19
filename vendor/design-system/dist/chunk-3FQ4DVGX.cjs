"use client";
'use strict';

var chunkGTWVPNYA_cjs = require('./chunk-GTWVPNYA.cjs');
var React = require('react');
var jsxRuntime = require('react/jsx-runtime');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var React__default = /*#__PURE__*/_interopDefault(React);

function isAbstractVisualConfig(value) {
  return typeof value === "object" && value !== null && !React__default.default.isValidElement(value) && "variant" in value && typeof value.variant === "string";
}
function AbstractVisualStage({
  variant,
  accentOverride,
  label,
  parallaxDepth = false,
  className
}) {
  const uid = React.useId().replace(/:/g, "");
  const isDecorative = !label;
  const accentColor = accentOverride || "var(--nb-category-accent, var(--nb-accent))";
  const stageStyle = {
    ["--ds-abstract-accent"]: accentColor
  };
  const depthMidClass = parallaxDepth ? "nb-parallax-layer ds-abstract-depth-mid" : "";
  const depthFrontClass = parallaxDepth ? "nb-parallax-layer ds-abstract-depth-front" : "";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      role: isDecorative ? void 0 : "img",
      "aria-label": isDecorative ? void 0 : label,
      "aria-hidden": isDecorative ? true : void 0,
      "data-ds-abstract-visual": variant,
      style: stageStyle,
      className: chunkGTWVPNYA_cjs.cn(
        "relative h-full w-full overflow-hidden bg-canvas-subtle select-none",
        className
      ),
      children: [
        variant === "blueprint-grid" && /* @__PURE__ */ jsxRuntime.jsxs(
          "svg",
          {
            viewBox: "0 0 800 500",
            preserveAspectRatio: "xMidYMid slice",
            className: "h-full w-full",
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("defs", { children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  "pattern",
                  {
                    id: `${uid}-bp-minor`,
                    width: "32",
                    height: "32",
                    patternUnits: "userSpaceOnUse",
                    children: /* @__PURE__ */ jsxRuntime.jsx(
                      "path",
                      {
                        d: "M 32 0 L 0 0 0 32",
                        fill: "none",
                        stroke: "var(--nb-rim)",
                        strokeWidth: "0.75"
                      }
                    )
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsxs(
                  "pattern",
                  {
                    id: `${uid}-bp-major`,
                    width: "128",
                    height: "128",
                    patternUnits: "userSpaceOnUse",
                    children: [
                      /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "128", height: "128", fill: `url(#${uid}-bp-minor)` }),
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "path",
                        {
                          d: "M 128 0 L 0 0 0 128",
                          fill: "none",
                          stroke: "var(--nb-ink-muted)",
                          strokeOpacity: "0.22",
                          strokeWidth: "1"
                        }
                      )
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsxs("radialGradient", { id: `${uid}-bp-glow`, cx: "68%", cy: "38%", r: "54%", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "stop",
                    {
                      offset: "0%",
                      stopColor: "var(--ds-abstract-accent)",
                      stopOpacity: "0.24"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "stop",
                    {
                      offset: "65%",
                      stopColor: "var(--ds-abstract-accent)",
                      stopOpacity: "0.06"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx("stop", { offset: "100%", stopColor: "var(--nb-canvas)", stopOpacity: "0" })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "800", height: "500", fill: "var(--nb-canvas)" }),
              /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "800", height: "500", fill: `url(#${uid}-bp-major)` }),
              /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "800", height: "500", fill: `url(#${uid}-bp-glow)` }),
              /* @__PURE__ */ jsxRuntime.jsxs("g", { className: depthMidClass, children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  "circle",
                  {
                    cx: "544",
                    cy: "224",
                    r: "148",
                    fill: "none",
                    stroke: "var(--ds-abstract-accent)",
                    strokeOpacity: "0.34",
                    strokeWidth: "1.2",
                    strokeDasharray: "4 6"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "circle",
                  {
                    cx: "544",
                    cy: "224",
                    r: "92",
                    fill: "var(--nb-surface-elevated)",
                    fillOpacity: "0.42",
                    stroke: "var(--ds-abstract-accent)",
                    strokeOpacity: "0.48",
                    strokeWidth: "1.25"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "line",
                  {
                    x1: "128",
                    y1: "224",
                    x2: "720",
                    y2: "224",
                    stroke: "var(--ds-abstract-accent)",
                    strokeOpacity: "0.28",
                    strokeWidth: "1"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "line",
                  {
                    x1: "544",
                    y1: "44",
                    x2: "544",
                    y2: "432",
                    stroke: "var(--ds-abstract-accent)",
                    strokeOpacity: "0.28",
                    strokeWidth: "1"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsxs("g", { className: depthFrontClass, children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  "rect",
                  {
                    x: "208",
                    y: "128",
                    width: "176",
                    height: "112",
                    rx: "14",
                    fill: "var(--nb-surface)",
                    fillOpacity: "0.72",
                    stroke: "var(--nb-rim)",
                    strokeWidth: "1.2"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "line",
                  {
                    x1: "232",
                    y1: "164",
                    x2: "348",
                    y2: "164",
                    stroke: "var(--ds-abstract-accent)",
                    strokeOpacity: "0.6",
                    strokeWidth: "2",
                    strokeLinecap: "round"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "line",
                  {
                    x1: "232",
                    y1: "190",
                    x2: "322",
                    y2: "190",
                    stroke: "var(--nb-ink-muted)",
                    strokeOpacity: "0.45",
                    strokeWidth: "1.5",
                    strokeLinecap: "round"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "line",
                  {
                    x1: "232",
                    y1: "210",
                    x2: "296",
                    y2: "210",
                    stroke: "var(--nb-ink-muted)",
                    strokeOpacity: "0.3",
                    strokeWidth: "1.5",
                    strokeLinecap: "round"
                  }
                ),
                [
                  [544, 224],
                  [384, 224],
                  [544, 132],
                  [636, 224],
                  [256, 352]
                ].map(([cx, cy], idx) => /* @__PURE__ */ jsxRuntime.jsxs("g", { children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "circle",
                    {
                      cx,
                      cy,
                      r: "9",
                      fill: "var(--nb-accent-soft)",
                      stroke: "var(--ds-abstract-accent)",
                      strokeOpacity: "0.55",
                      strokeWidth: "1"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx("circle", { cx, cy, r: "3.2", fill: "var(--ds-abstract-accent)" })
                ] }, idx))
              ] })
            ]
          }
        ),
        variant === "topology-flow" && /* @__PURE__ */ jsxRuntime.jsxs(
          "svg",
          {
            viewBox: "0 0 800 500",
            preserveAspectRatio: "xMidYMid slice",
            className: "h-full w-full",
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("defs", { children: [
                /* @__PURE__ */ jsxRuntime.jsxs(
                  "linearGradient",
                  {
                    id: `${uid}-tf-bg`,
                    x1: "0%",
                    y1: "0%",
                    x2: "100%",
                    y2: "100%",
                    children: [
                      /* @__PURE__ */ jsxRuntime.jsx("stop", { offset: "0%", stopColor: "var(--nb-canvas)" }),
                      /* @__PURE__ */ jsxRuntime.jsx("stop", { offset: "55%", stopColor: "var(--nb-canvas-subtle)" }),
                      /* @__PURE__ */ jsxRuntime.jsx("stop", { offset: "100%", stopColor: "var(--nb-surface-elevated)" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsxs(
                  "linearGradient",
                  {
                    id: `${uid}-tf-edge`,
                    x1: "0%",
                    y1: "0%",
                    x2: "100%",
                    y2: "0%",
                    children: [
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "stop",
                        {
                          offset: "0%",
                          stopColor: "var(--ds-abstract-accent)",
                          stopOpacity: "0.2"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "stop",
                        {
                          offset: "50%",
                          stopColor: "var(--ds-abstract-accent)",
                          stopOpacity: "0.72"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "stop",
                        {
                          offset: "100%",
                          stopColor: "var(--ds-abstract-accent)",
                          stopOpacity: "0.28"
                        }
                      )
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsxs("radialGradient", { id: `${uid}-tf-halo`, cx: "58%", cy: "46%", r: "48%", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "stop",
                    {
                      offset: "0%",
                      stopColor: "var(--ds-abstract-accent)",
                      stopOpacity: "0.22"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx("stop", { offset: "100%", stopColor: "var(--nb-canvas)", stopOpacity: "0" })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "800", height: "500", fill: `url(#${uid}-tf-bg)` }),
              /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "800", height: "500", fill: `url(#${uid}-tf-halo)` }),
              /* @__PURE__ */ jsxRuntime.jsxs("g", { className: depthMidClass, fill: "none", children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  "path",
                  {
                    d: "M 88 260 C 210 260, 210 138, 344 138 C 460 138, 480 232, 608 232 L 724 232",
                    stroke: `url(#${uid}-tf-edge)`,
                    strokeWidth: "2.2"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "path",
                  {
                    d: "M 88 260 C 216 260, 224 260, 344 260 C 464 260, 484 232, 608 232",
                    stroke: "var(--ds-abstract-accent)",
                    strokeOpacity: "0.45",
                    strokeWidth: "1.6",
                    strokeDasharray: "6 6"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "path",
                  {
                    d: "M 88 260 C 208 260, 226 376, 360 376 C 482 376, 510 318, 636 318 L 732 318",
                    stroke: "var(--nb-ink-muted)",
                    strokeOpacity: "0.34",
                    strokeWidth: "1.6"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "path",
                  {
                    d: "M 344 138 C 430 138, 444 96, 560 96 L 710 96",
                    stroke: "var(--nb-ink-muted)",
                    strokeOpacity: "0.28",
                    strokeWidth: "1.25"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("g", { className: depthFrontClass, children: [
                { x: 112, y: 260, r: 16, active: false },
                { x: 344, y: 138, r: 22, active: true },
                { x: 344, y: 260, r: 18, active: false },
                { x: 360, y: 376, r: 15, active: false },
                { x: 560, y: 96, r: 13, active: false },
                { x: 608, y: 232, r: 26, active: true },
                { x: 636, y: 318, r: 15, active: false }
              ].map((node, idx) => /* @__PURE__ */ jsxRuntime.jsxs("g", { children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  "circle",
                  {
                    cx: node.x,
                    cy: node.y,
                    r: node.r + 8,
                    fill: "var(--ds-abstract-accent)",
                    fillOpacity: node.active ? "0.13" : "0.06"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "circle",
                  {
                    cx: node.x,
                    cy: node.y,
                    r: node.r,
                    fill: "var(--nb-surface)",
                    stroke: node.active ? "var(--ds-abstract-accent)" : "var(--nb-rim)",
                    strokeWidth: node.active ? "2" : "1.4"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "circle",
                  {
                    cx: node.x,
                    cy: node.y,
                    r: node.active ? 5.5 : 3.5,
                    fill: "var(--ds-abstract-accent)",
                    fillOpacity: node.active ? "0.92" : "0.55"
                  }
                )
              ] }, idx)) })
            ]
          }
        ),
        variant === "editorial-geometric" && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "svg",
            {
              viewBox: "0 0 800 500",
              preserveAspectRatio: "xMidYMid slice",
              className: "h-full w-full",
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("defs", { children: [
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "linearGradient",
                    {
                      id: `${uid}-eg-plane`,
                      x1: "0%",
                      y1: "0%",
                      x2: "100%",
                      y2: "100%",
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx("stop", { offset: "0%", stopColor: "var(--nb-canvas)" }),
                        /* @__PURE__ */ jsxRuntime.jsx("stop", { offset: "100%", stopColor: "var(--nb-surface-elevated)" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "linearGradient",
                    {
                      id: `${uid}-eg-arch`,
                      x1: "0%",
                      y1: "0%",
                      x2: "0%",
                      y2: "100%",
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "stop",
                          {
                            offset: "0%",
                            stopColor: "var(--ds-abstract-accent)",
                            stopOpacity: "0.28"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "stop",
                          {
                            offset: "100%",
                            stopColor: "var(--ds-abstract-accent)",
                            stopOpacity: "0.04"
                          }
                        )
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "800", height: "500", fill: `url(#${uid}-eg-plane)` }),
                /* @__PURE__ */ jsxRuntime.jsxs("g", { className: depthMidClass, children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "rect",
                    {
                      x: "440",
                      y: "0",
                      width: "360",
                      height: "500",
                      fill: "var(--nb-surface)",
                      fillOpacity: "0.58"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "line",
                    {
                      x1: "440",
                      y1: "0",
                      x2: "440",
                      y2: "500",
                      stroke: "var(--nb-rim)",
                      strokeWidth: "1.2"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "path",
                    {
                      d: "M 488 500 L 488 220 A 132 132 0 0 1 752 220 L 752 500 Z",
                      fill: `url(#${uid}-eg-arch)`,
                      stroke: "var(--ds-abstract-accent)",
                      strokeOpacity: "0.32",
                      strokeWidth: "1.2"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntime.jsxs("g", { className: depthFrontClass, children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "circle",
                    {
                      cx: "316",
                      cy: "240",
                      r: "118",
                      fill: "var(--nb-surface)",
                      fillOpacity: "0.72",
                      stroke: "var(--nb-rim)",
                      strokeWidth: "1.2"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "circle",
                    {
                      cx: "352",
                      cy: "214",
                      r: "52",
                      fill: "var(--ds-abstract-accent)",
                      fillOpacity: "0.22"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "line",
                    {
                      x1: "72",
                      y1: "382",
                      x2: "412",
                      y2: "382",
                      stroke: "var(--nb-ink-muted)",
                      strokeOpacity: "0.28",
                      strokeWidth: "1"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "line",
                    {
                      x1: "72",
                      y1: "406",
                      x2: "268",
                      y2: "406",
                      stroke: "var(--ds-abstract-accent)",
                      strokeOpacity: "0.45",
                      strokeWidth: "1.5"
                    }
                  )
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "div",
            {
              "aria-hidden": "true",
              className: "nb-film-grain pointer-events-none absolute inset-0 opacity-[0.06]"
            }
          )
        ] }),
        variant === "workspace-aurora" && /* @__PURE__ */ jsxRuntime.jsxs(
          "svg",
          {
            viewBox: "0 0 800 500",
            preserveAspectRatio: "xMidYMid slice",
            className: "h-full w-full",
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("defs", { children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  "pattern",
                  {
                    id: `${uid}-wa-dots`,
                    width: "24",
                    height: "24",
                    patternUnits: "userSpaceOnUse",
                    children: /* @__PURE__ */ jsxRuntime.jsx(
                      "circle",
                      {
                        cx: "2",
                        cy: "2",
                        r: "1.15",
                        fill: "var(--nb-ink-muted)",
                        fillOpacity: "0.28"
                      }
                    )
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsxs("radialGradient", { id: `${uid}-wa-a`, cx: "26%", cy: "24%", r: "52%", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "stop",
                    {
                      offset: "0%",
                      stopColor: "var(--ds-abstract-accent)",
                      stopOpacity: "0.26"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "stop",
                    {
                      offset: "65%",
                      stopColor: "var(--ds-abstract-accent)",
                      stopOpacity: "0.06"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx("stop", { offset: "100%", stopColor: "var(--nb-canvas)", stopOpacity: "0" })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsxs("radialGradient", { id: `${uid}-wa-b`, cx: "78%", cy: "72%", r: "48%", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "stop",
                    {
                      offset: "0%",
                      stopColor: "var(--nb-info, var(--nb-accent))",
                      stopOpacity: "0.22"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "stop",
                    {
                      offset: "70%",
                      stopColor: "var(--nb-info, var(--nb-accent))",
                      stopOpacity: "0.04"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx("stop", { offset: "100%", stopColor: "var(--nb-canvas)", stopOpacity: "0" })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "800", height: "500", fill: "var(--nb-canvas)" }),
              /* @__PURE__ */ jsxRuntime.jsxs("g", { className: depthMidClass, children: [
                /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "800", height: "500", fill: `url(#${uid}-wa-a)` }),
                /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "800", height: "500", fill: `url(#${uid}-wa-b)` })
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("rect", { width: "800", height: "500", fill: `url(#${uid}-wa-dots)` }),
              /* @__PURE__ */ jsxRuntime.jsxs("g", { className: depthFrontClass, children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  "rect",
                  {
                    x: "448",
                    y: "96",
                    width: "268",
                    height: "164",
                    rx: "18",
                    fill: "var(--nb-surface)",
                    fillOpacity: "0.68",
                    stroke: "var(--nb-rim)",
                    strokeWidth: "1.2"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "rect",
                  {
                    x: "472",
                    y: "124",
                    width: "92",
                    height: "10",
                    rx: "5",
                    fill: "var(--ds-abstract-accent)",
                    fillOpacity: "0.65"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "rect",
                  {
                    x: "472",
                    y: "152",
                    width: "216",
                    height: "8",
                    rx: "4",
                    fill: "var(--nb-ink-muted)",
                    fillOpacity: "0.25"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "rect",
                  {
                    x: "472",
                    y: "172",
                    width: "174",
                    height: "8",
                    rx: "4",
                    fill: "var(--nb-ink-muted)",
                    fillOpacity: "0.18"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "rect",
                  {
                    x: "472",
                    y: "206",
                    width: "66",
                    height: "26",
                    rx: "8",
                    fill: "var(--nb-accent-soft)",
                    stroke: "var(--ds-abstract-accent)",
                    strokeOpacity: "0.35",
                    strokeWidth: "1"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "rect",
                  {
                    x: "548",
                    y: "206",
                    width: "66",
                    height: "26",
                    rx: "8",
                    fill: "var(--nb-surface-elevated)",
                    stroke: "var(--nb-rim)",
                    strokeWidth: "1"
                  }
                )
              ] })
            ]
          }
        )
      ]
    }
  );
}
function renderAbstractVisualSlot(slot, options) {
  if (!slot) return null;
  if (isAbstractVisualConfig(slot)) {
    return /* @__PURE__ */ jsxRuntime.jsx(
      AbstractVisualStage,
      {
        ...slot,
        parallaxDepth: slot.parallaxDepth ?? options?.parallaxDepth ?? false,
        className: options?.className
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: slot });
}
var AbstractVisualStage_default = AbstractVisualStage;

exports.AbstractVisualStage = AbstractVisualStage;
exports.AbstractVisualStage_default = AbstractVisualStage_default;
exports.isAbstractVisualConfig = isAbstractVisualConfig;
exports.renderAbstractVisualSlot = renderAbstractVisualSlot;
//# sourceMappingURL=chunk-3FQ4DVGX.cjs.map
