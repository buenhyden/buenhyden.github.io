"use client";
'use strict';

var jsxRuntime = require('react/jsx-runtime');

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

exports.DualModeFilmFilterDefs = DualModeFilmFilterDefs;
//# sourceMappingURL=DualModeFilmFilterDefs.cjs.map
//# sourceMappingURL=DualModeFilmFilterDefs.cjs.map