"use client";
'use strict';

var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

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
  const autoId = react.useId();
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
  const autoId = react.useId();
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
  const autoId = react.useId();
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
  const autoId = react.useId();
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

exports.SearchFilterInput = SearchFilterInput;
exports.SelectField = SelectField;
exports.SwitchToggle = SwitchToggle;
exports.TextField = TextField;
exports.TextareaField = TextareaField;
//# sourceMappingURL=FormFields.cjs.map
//# sourceMappingURL=FormFields.cjs.map