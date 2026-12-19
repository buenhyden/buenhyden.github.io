"use client";
import { useNativeDialog } from './chunk-UZ45AV4P.js';
import { useRef, useId } from 'react';
import { X } from 'lucide-react';
import { jsxs, jsx } from 'react/jsx-runtime';

function MediaLightboxModal({
  open,
  onClose,
  title,
  caption,
  metaLabel,
  closeLabel = "Close lightbox",
  children
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  useNativeDialog(dialogRef, { open, onClose });
  return /* @__PURE__ */ jsxs(
    "dialog",
    {
      ref: dialogRef,
      "data-ds-no-print": "true",
      "aria-labelledby": title ? titleId : void 0,
      "aria-label": !title ? caption || "Expanded media viewer" : void 0,
      ...{ closedby: "any" },
      className: "ds-native-modal m-auto max-h-[92vh] w-[calc(100%-1.5rem)] max-w-5xl flex-col overflow-hidden rounded-2xl border border-rim bg-surface/96 p-0 text-ink shadow-elevation backdrop-blur-2xl open:flex",
      children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-4 border-b border-rim px-4 py-3 sm:px-6", children: [
          /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
            title && /* @__PURE__ */ jsx(
              "h2",
              {
                id: titleId,
                className: "truncate font-serif text-base font-semibold text-ink sm:text-lg",
                children: title
              }
            ),
            metaLabel && /* @__PURE__ */ jsx("p", { className: "font-mono text-xs tabular-nums text-ink-muted", children: metaLabel })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => dialogRef.current?.close(),
              "aria-label": closeLabel,
              className: "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-rim bg-canvas-subtle/60 text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink",
              children: /* @__PURE__ */ jsx(X, { "aria-hidden": "true", className: "h-4 w-4" })
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "flex flex-1 items-center justify-center overflow-auto bg-canvas/85 p-3 sm:p-6", children }),
        caption && /* @__PURE__ */ jsx("div", { className: "border-t border-rim bg-surface/95 px-4 py-3 text-xs leading-relaxed text-ink-secondary sm:px-6", children: caption })
      ]
    }
  );
}
var MediaLightboxModal_default = MediaLightboxModal;

export { MediaLightboxModal, MediaLightboxModal_default };
//# sourceMappingURL=chunk-CHZEHDDU.js.map
