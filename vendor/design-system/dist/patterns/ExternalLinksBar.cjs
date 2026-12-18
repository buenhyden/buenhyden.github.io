"use client";
'use strict';

var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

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

exports.ExternalLinksBar = ExternalLinksBar;
//# sourceMappingURL=ExternalLinksBar.cjs.map
//# sourceMappingURL=ExternalLinksBar.cjs.map