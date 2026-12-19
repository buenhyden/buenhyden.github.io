"use client";
'use strict';

var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

function AccordionGroup({
  items,
  allowMultiple = false,
  defaultOpenIds = [],
  className = ""
}) {
  const groupName = react.useId();
  const containerRef = react.useRef(null);
  const initializedRef = react.useRef(false);
  react.useEffect(() => {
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
  react.useEffect(() => {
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
                item.kicker && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "block font-mono text-xs font-medium text-accent", children: item.kicker }),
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
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            tabIndex: 0,
            role: "region",
            "aria-label": caption || title || "Data specification table",
            className: "w-full overflow-x-auto overscroll-x-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/55",
            children: /* @__PURE__ */ jsxRuntime.jsxs("table", { className: `w-full ${minWidthClass} text-left text-xs`, children: [
              caption && /* @__PURE__ */ jsxRuntime.jsx("caption", { className: "sr-only", children: caption }),
              /* @__PURE__ */ jsxRuntime.jsx("thead", { className: "sticky top-0 z-10 bg-canvas/90 backdrop-blur-sm", children: /* @__PURE__ */ jsxRuntime.jsx("tr", { className: "border-b border-rim font-mono text-xs text-ink-muted", children: columns.map((col) => /* @__PURE__ */ jsxRuntime.jsx(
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
                        children: col.renderCell ? col.renderCell(row, rIdx) : rawVal !== void 0 && rawVal !== null ? String(rawVal) : "-"
                      },
                      col.key
                    );
                  })
                },
                getRowKey(row, rIdx)
              )) })
            ] })
          }
        )
      ]
    }
  );
}

exports.AccordionGroup = AccordionGroup;
exports.DataSpecTable = DataSpecTable;
//# sourceMappingURL=chunk-HQMKQBZD.cjs.map
