"use client";
import { jsx } from 'react/jsx-runtime';

function OverlappingDeck({
  id,
  categoryScope = "all",
  overlapClass,
  className = "",
  children
}) {
  const resolvedOverlap = overlapClass ?? "-mt-8 sm:-mt-10 lg:-mt-12";
  return /* @__PURE__ */ jsx(
    "section",
    {
      id,
      "data-category": categoryScope === "all" ? void 0 : categoryScope,
      className: `${resolvedOverlap} relative z-20 mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 sm:pb-24 ${className}`,
      children: /* @__PURE__ */ jsx("div", { className: "w-full rounded-2xl border border-rim bg-surface/94 p-5 shadow-elevation backdrop-blur-xl transition-colors duration-500 sm:p-8 lg:p-10", children })
    }
  );
}

export { OverlappingDeck };
//# sourceMappingURL=OverlappingDeck.js.map
//# sourceMappingURL=OverlappingDeck.js.map