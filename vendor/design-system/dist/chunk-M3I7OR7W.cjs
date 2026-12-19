"use client";
'use strict';

var chunk6ZFHLFQ5_cjs = require('./chunk-6ZFHLFQ5.cjs');
var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

function MediaLightboxModal({
  open,
  onClose,
  title,
  caption,
  metaLabel,
  closeLabel = "Close lightbox",
  children
}) {
  const dialogRef = react.useRef(null);
  const titleId = react.useId();
  chunk6ZFHLFQ5_cjs.useNativeDialog(dialogRef, { open, onClose });
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "dialog",
    {
      ref: dialogRef,
      "data-ds-no-print": "true",
      "aria-labelledby": title ? titleId : void 0,
      "aria-label": !title ? caption || "Expanded media viewer" : void 0,
      ...{ closedby: "any" },
      className: "ds-native-modal m-auto max-h-[92vh] w-[calc(100%-1.5rem)] max-w-5xl flex-col overflow-hidden rounded-2xl border border-rim bg-surface/96 p-0 text-ink shadow-elevation backdrop-blur-2xl open:flex",
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between gap-4 border-b border-rim px-4 py-3 sm:px-6", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
            title && /* @__PURE__ */ jsxRuntime.jsx(
              "h2",
              {
                id: titleId,
                className: "truncate font-serif text-base font-semibold text-ink sm:text-lg",
                children: title
              }
            ),
            metaLabel && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs tabular-nums text-ink-muted", children: metaLabel })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: () => dialogRef.current?.close(),
              "aria-label": closeLabel,
              className: "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-rim bg-canvas-subtle/60 text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { "aria-hidden": "true", className: "h-4 w-4" })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-1 items-center justify-center overflow-auto bg-canvas/85 p-3 sm:p-6", children }),
        caption && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "border-t border-rim bg-surface/95 px-4 py-3 text-xs leading-relaxed text-ink-secondary sm:px-6", children: caption })
      ]
    }
  );
}
var MediaLightboxModal_default = MediaLightboxModal;

exports.MediaLightboxModal = MediaLightboxModal;
exports.MediaLightboxModal_default = MediaLightboxModal_default;
//# sourceMappingURL=chunk-M3I7OR7W.cjs.map
