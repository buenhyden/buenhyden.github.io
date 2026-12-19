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
      className: `relative flex items-center gap-2 rounded-xl border border-control-border bg-surface px-3.5 transition-colors focus-within:border-accent ${heightClass} ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { "aria-hidden": "true", className: "h-3.5 w-3.5 text-ink-muted shrink-0" }),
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
            className: "ds-field-control w-full min-w-0 bg-transparent text-[max(1rem,1em)] text-ink placeholder:text-ink-muted focus:outline-none md:text-sm [&::-webkit-search-cancel-button]:hidden"
          }
        ),
        resultCountBadge !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs tabular-nums text-ink-muted whitespace-nowrap shrink-0", children: resultCountBadge }),
        value.length > 0 ? /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            onClick: () => onChange(""),
            "aria-label": clearLabel,
            className: "inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink shrink-0",
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { "aria-hidden": "true", className: "h-3.5 w-3.5" })
          }
        ) : shortcutHint && /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: "hidden rounded border border-rim bg-canvas-subtle/70 px-1.5 py-0.5 font-mono text-xs text-ink-muted sm:inline-block shrink-0", children: shortcutHint })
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
      !required && optionalLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs text-ink-muted", children: optionalLabel })
    ] }),
    hint && /* @__PURE__ */ jsxRuntime.jsx("p", { id: `${id}-hint`, className: "text-xs text-ink-muted", children: hint }),
    children,
    error && /* @__PURE__ */ jsxRuntime.jsxs(
      "p",
      {
        id: `${id}-error`,
        role: "alert",
        className: "inline-flex items-center gap-1.5 text-xs font-medium text-danger",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertCircle, { "aria-hidden": "true", className: "h-3.5 w-3.5 text-danger shrink-0" }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: error })
        ]
      }
    )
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
  const describedBy = [hint ? `${autoId}-hint` : "", error ? `${autoId}-error` : ""].filter(Boolean).join(" ") || void 0;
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
          className: `flex min-h-11 items-center gap-2 rounded-xl border bg-surface px-3.5 py-2 transition-colors focus-within:border-accent md:min-h-10 ${error ? "border-danger ring-1 ring-danger-rim" : "border-control-border"} ${disabled ? "opacity-50" : ""}`,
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
                className: "ds-field-control w-full min-w-0 bg-transparent text-[max(1rem,1em)] text-ink placeholder:text-ink-muted focus:outline-none md:text-sm"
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
  const describedBy = [hint ? `${autoId}-hint` : "", error ? `${autoId}-error` : ""].filter(Boolean).join(" ") || void 0;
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
            className: `ds-field-control w-full rounded-xl border bg-surface px-3.5 py-2.5 text-[max(1rem,1em)] leading-relaxed text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none md:text-sm ${error ? "border-danger ring-1 ring-danger-rim" : "border-control-border"} ${disabled ? "opacity-50" : ""}`
          }
        ),
        maxLength !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "font-mono text-xs tabular-nums text-ink-muted", children: [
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
  name,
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
  const describedBy = [hint ? `${autoId}-hint` : "", error ? `${autoId}-error` : ""].filter(Boolean).join(" ") || void 0;
  const heightClass = size === "sm" ? "min-h-10 py-1.5 md:min-h-9" : "min-h-11 py-2 md:min-h-10";
  const selectControl = /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative w-full", children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      "select",
      {
        id: autoId,
        name,
        value,
        required,
        disabled,
        "aria-label": !label ? ariaLabel : void 0,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy,
        onChange: (e) => onChange(e.target.value),
        className: `ds-field-control ds-select w-full appearance-none rounded-xl border bg-surface pr-9 pl-3.5 text-[max(1rem,1em)] font-medium text-ink transition-colors focus:border-accent focus:outline-none disabled:opacity-50 md:text-sm ${heightClass} ${error ? "border-danger ring-1 ring-danger-rim" : "border-control-border"}`,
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
function CheckboxField({
  checked,
  onChange,
  label,
  name,
  hint,
  error,
  required = false,
  disabled = false,
  className = ""
}) {
  const autoId = react.useId();
  const describedBy = [hint ? `${autoId}-hint` : "", error ? `${autoId}-error` : ""].filter(Boolean).join(" ") || void 0;
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: `w-full space-y-1.5 ${className}`, children: [
    /* @__PURE__ */ jsxRuntime.jsxs(
      "label",
      {
        htmlFor: autoId,
        className: `flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border bg-surface px-4 py-3 transition-colors ${error ? "border-danger ring-1 ring-danger-rim" : checked ? "border-accent/60 bg-accent-soft/35" : "border-control-border hover:border-accent/60"} ${disabled ? "pointer-events-none opacity-50" : ""}`,
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "input",
            {
              id: autoId,
              name,
              type: "checkbox",
              checked,
              required,
              disabled,
              "aria-invalid": Boolean(error),
              "aria-describedby": describedBy,
              onChange: (e) => onChange(e.target.checked),
              className: "ds-field-control mt-0.5 h-4 w-4 shrink-0 rounded border-rim accent-[var(--nb-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "min-w-0 space-y-0.5", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "block text-xs font-medium text-ink", children: [
              label,
              required && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "ml-1 font-mono text-accent", children: "*" })
            ] }),
            hint && /* @__PURE__ */ jsxRuntime.jsx("span", { id: `${autoId}-hint`, className: "block text-xs text-ink-muted", children: hint })
          ] })
        ]
      }
    ),
    error && /* @__PURE__ */ jsxRuntime.jsxs(
      "p",
      {
        id: `${autoId}-error`,
        role: "alert",
        className: "inline-flex items-center gap-1.5 text-xs font-medium text-danger",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertCircle, { "aria-hidden": "true", className: "h-3.5 w-3.5 text-danger shrink-0" }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: error })
        ]
      }
    )
  ] });
}
function RadioCardGroup({
  legend,
  name,
  options,
  value,
  onChange,
  hint,
  error,
  required = false,
  columns = 2,
  className = ""
}) {
  const groupId = react.useId();
  const groupName = name || `radio-group-${groupId}`;
  const describedBy = [hint ? `${groupId}-hint` : "", error ? `${groupId}-error` : ""].filter(Boolean).join(" ") || void 0;
  const colClass = columns === 1 ? "grid-cols-1" : columns === 3 ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 sm:grid-cols-2";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "fieldset",
    {
      "aria-describedby": describedBy,
      "aria-invalid": Boolean(error),
      className: `w-full space-y-2 border-0 p-0 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("legend", { className: "text-xs font-medium text-ink", children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: legend }),
          required && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "ml-1 font-mono text-accent", children: "*" })
        ] }),
        hint && /* @__PURE__ */ jsxRuntime.jsx("p", { id: `${groupId}-hint`, className: "text-xs text-ink-muted", children: hint }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: `grid gap-3 pt-1 ${colClass}`, children: options.map((opt) => {
          const isSelected = opt.value === value;
          const optId = `${groupId}-${opt.value}`;
          return /* @__PURE__ */ jsxRuntime.jsxs(
            "label",
            {
              htmlFor: optId,
              className: `relative flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-accent/60 ${error ? "border-danger bg-surface" : isSelected ? "border-accent bg-accent-soft/45" : "border-control-border bg-surface hover:border-accent/60"} ${opt.disabled ? "pointer-events-none opacity-45" : ""}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  "input",
                  {
                    id: optId,
                    type: "radio",
                    name: groupName,
                    value: opt.value,
                    checked: isSelected,
                    required,
                    disabled: opt.disabled,
                    onChange: () => onChange(opt.value),
                    className: "ds-field-control mt-0.5 h-4 w-4 shrink-0 accent-[var(--nb-accent)] focus:outline-none"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "min-w-0 flex-1 space-y-1", children: [
                  /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "flex flex-wrap items-center justify-between gap-2", children: [
                    /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs font-semibold text-ink", children: opt.label }),
                    opt.badge && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "rounded-md border border-rim bg-canvas-subtle px-2 py-0.5 font-mono text-xs tabular-nums text-ink-secondary", children: opt.badge })
                  ] }),
                  opt.description && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "block text-xs leading-relaxed text-ink-secondary", children: opt.description })
                ] })
              ]
            },
            opt.value
          );
        }) }),
        error && /* @__PURE__ */ jsxRuntime.jsxs(
          "p",
          {
            id: `${groupId}-error`,
            role: "alert",
            className: "inline-flex items-center gap-1.5 text-xs font-medium text-danger",
            children: [
              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertCircle, { "aria-hidden": "true", className: "h-3.5 w-3.5 text-danger shrink-0" }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: error })
            ]
          }
        )
      ]
    }
  );
}

exports.CheckboxField = CheckboxField;
exports.RadioCardGroup = RadioCardGroup;
exports.SearchFilterInput = SearchFilterInput;
exports.SelectField = SelectField;
exports.SwitchToggle = SwitchToggle;
exports.TextField = TextField;
exports.TextareaField = TextareaField;
//# sourceMappingURL=chunk-LUNKFI4P.cjs.map
