"use client";
'use strict';

var chunk3FQ4DVGX_cjs = require('./chunk-3FQ4DVGX.cjs');
var chunkJSIGHLTZ_cjs = require('./chunk-JSIGHLTZ.cjs');
var chunkBKEAMA4C_cjs = require('./chunk-BKEAMA4C.cjs');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

function UnifiedArchiveCard({
  href,
  title,
  excerpt,
  layout = "grid",
  categoryTone = "neutral",
  kickerLabel,
  codeLabel,
  dateLabel,
  durationLabel,
  seriesLabel,
  dayThumbVariant,
  nightThumbVariant,
  dayThumbSrc,
  nightThumbSrc,
  dayThumbAlt,
  nightThumbAlt,
  abstractVisual,
  placeholderLabel,
  theme,
  thumbnailOverlay,
  microSubtitle,
  secondaryLink,
  readLabel = "Read",
  onBeforeNavigate,
  onHoverHref
}) {
  if (layout === "list") {
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "article",
      {
        "data-category": categoryTone === "neutral" ? void 0 : categoryTone,
        className: "nb-cv-auto group relative flex flex-col gap-4 rounded-2xl border border-rim bg-canvas-subtle/50 p-4 shadow-none transition-colors hover:border-category/50 hover:bg-surface-elevated/85 sm:flex-row sm:items-center sm:gap-6 sm:p-5",
        children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl border border-rim bg-canvas-subtle sm:w-48 md:w-56", children: [
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]", children: abstractVisual ? chunk3FQ4DVGX_cjs.renderAbstractVisualSlot(abstractVisual) : /* @__PURE__ */ jsxRuntime.jsx(
              chunkBKEAMA4C_cjs.DualLightingStagePlane,
              {
                dayVariant: dayThumbVariant,
                nightVariant: nightThumbVariant,
                daySrc: dayThumbSrc,
                nightSrc: nightThumbSrc,
                dayAlt: dayThumbAlt || title,
                nightAlt: nightThumbAlt || title,
                theme,
                sizes: "(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 360px",
                placeholderVariant: "thumbnail",
                categoryTone,
                placeholderLabel
              }
            ) }),
            thumbnailOverlay && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute top-2.5 left-2.5 z-10", children: thumbnailOverlay })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs text-ink-muted", children: [
              kickerLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-semibold text-category", children: kickerLabel }),
              kickerLabel && codeLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
              codeLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono tabular-nums", children: codeLabel }),
              dateLabel && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "tabular-nums", children: dateLabel })
              ] }),
              durationLabel && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: durationLabel })
              ] }),
              seriesLabel && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-category", children: seriesLabel })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-1.5 break-keep font-serif text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-category sm:text-xl", children: /* @__PURE__ */ jsxRuntime.jsx(
              chunkJSIGHLTZ_cjs.AppLink_default,
              {
                href,
                onClick: onBeforeNavigate,
                onHoverHref,
                className: "after:absolute after:inset-0 after:z-10",
                children: title
              }
            ) }),
            microSubtitle && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-1.5 text-xs text-ink-secondary", children: microSubtitle }),
            secondaryLink && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-1.5", children: secondaryLink.external ? /* @__PURE__ */ jsxRuntime.jsxs(
              "a",
              {
                href: secondaryLink.href,
                target: "_blank",
                rel: "noopener noreferrer",
                className: "relative z-20 inline-flex items-center gap-1 font-mono text-xs font-medium text-category transition-colors hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: secondaryLink.label })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntime.jsxs(
              chunkJSIGHLTZ_cjs.AppLink_default,
              {
                href: secondaryLink.href,
                onHoverHref,
                className: "relative z-20 inline-flex items-center gap-1 font-mono text-xs font-medium text-category transition-colors hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: secondaryLink.label })
                ]
              }
            ) }),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2 line-clamp-2 text-sm leading-relaxed text-ink-secondary", children: excerpt })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "hidden shrink-0 items-center gap-1 font-mono text-xs font-medium text-category md:inline-flex", children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: readLabel }),
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3.5 w-3.5 transition-transform group-hover:translate-x-1" })
          ] })
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "article",
    {
      "data-category": categoryTone === "neutral" ? void 0 : categoryTone,
      className: "nb-cv-auto group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/50 shadow-none transition-colors duration-200 hover:border-category/50 hover:bg-surface-elevated/80",
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative aspect-[16/10] w-full overflow-hidden border-b border-rim bg-canvas-subtle", children: [
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]", children: abstractVisual ? chunk3FQ4DVGX_cjs.renderAbstractVisualSlot(abstractVisual) : /* @__PURE__ */ jsxRuntime.jsx(
              chunkBKEAMA4C_cjs.DualLightingStagePlane,
              {
                dayVariant: dayThumbVariant,
                nightVariant: nightThumbVariant,
                daySrc: dayThumbSrc,
                nightSrc: nightThumbSrc,
                dayAlt: dayThumbAlt || title,
                nightAlt: nightThumbAlt || title,
                theme,
                sizes: "(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 360px",
                placeholderVariant: "thumbnail",
                categoryTone,
                placeholderLabel
              }
            ) }),
            thumbnailOverlay && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute top-3 left-3 z-10", children: thumbnailOverlay })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-5 sm:p-6", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs text-ink-muted", children: [
              kickerLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-semibold text-category", children: kickerLabel }),
              kickerLabel && codeLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
              codeLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono tabular-nums", children: codeLabel }),
              seriesLabel && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-category", children: seriesLabel })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mt-2.5 break-keep font-serif text-xl font-semibold leading-snug text-ink transition-colors group-hover:text-category", children: /* @__PURE__ */ jsxRuntime.jsx(
              chunkJSIGHLTZ_cjs.AppLink_default,
              {
                href,
                onClick: onBeforeNavigate,
                onHoverHref,
                className: "after:absolute after:inset-0 after:z-10",
                children: title
              }
            ) }),
            microSubtitle && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-2 text-xs text-ink-secondary", children: microSubtitle }),
            secondaryLink && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-2", children: secondaryLink.external ? /* @__PURE__ */ jsxRuntime.jsxs(
              "a",
              {
                href: secondaryLink.href,
                target: "_blank",
                rel: "noopener noreferrer",
                className: "relative z-20 inline-flex items-center gap-1 font-mono text-xs font-medium text-category transition-colors hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: secondaryLink.label })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntime.jsxs(
              chunkJSIGHLTZ_cjs.AppLink_default,
              {
                href: secondaryLink.href,
                onHoverHref,
                className: "relative z-20 inline-flex items-center gap-1 font-mono text-xs font-medium text-category transition-colors hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: secondaryLink.label })
                ]
              }
            ) }),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2.5 line-clamp-2 text-sm leading-relaxed text-ink-secondary", children: excerpt })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between border-t border-rim px-5 py-3.5 text-xs text-ink-muted sm:px-6", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
            dateLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "tabular-nums", children: dateLabel }),
            dateLabel && durationLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
            durationLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { children: durationLabel })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "inline-flex items-center gap-1 font-mono font-medium text-category", children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: readLabel }),
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowRight, { className: "h-3.5 w-3.5 transition-transform group-hover:translate-x-1" })
          ] })
        ] })
      ]
    }
  );
}

exports.UnifiedArchiveCard = UnifiedArchiveCard;
//# sourceMappingURL=chunk-7RKNFFS7.cjs.map
