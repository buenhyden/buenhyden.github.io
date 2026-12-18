"use client";
'use strict';

var react = require('react');
var lucideReact = require('lucide-react');
var NextLink = require('next/link');
var jsxRuntime = require('react/jsx-runtime');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var NextLink__default = /*#__PURE__*/_interopDefault(NextLink);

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
  const handlePointerEnter = react.useCallback(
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
  const [expanded, setExpanded] = react.useState(false);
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

exports.ActionButton = ActionButton;
exports.FilterChipBar = FilterChipBar;
exports.SegmentedControl = SegmentedControl;
//# sourceMappingURL=ActionControls.cjs.map
//# sourceMappingURL=ActionControls.cjs.map