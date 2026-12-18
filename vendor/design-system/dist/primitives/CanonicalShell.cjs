"use client";
'use strict';

var jsxRuntime = require('react/jsx-runtime');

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

exports.CanonicalShell = CanonicalShell;
//# sourceMappingURL=CanonicalShell.cjs.map
//# sourceMappingURL=CanonicalShell.cjs.map