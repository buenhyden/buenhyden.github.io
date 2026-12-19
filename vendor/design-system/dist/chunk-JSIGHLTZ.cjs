"use client";
'use strict';

var chunkLP46OXU2_cjs = require('./chunk-LP46OXU2.cjs');
var react = require('react');
var jsxRuntime = require('react/jsx-runtime');

var STATIC_NON_HTML_EXT_RE = /\.(?:xml|json|txt|pdf|rss|atom|webmanifest|svg|csv|zip)(?:[?#].*)?$/i;
function resolveHrefString(href) {
  if (typeof href === "string") return href;
  if (href && typeof href === "object") {
    const pathname = href.pathname ?? "";
    let search = "";
    if (href.query) {
      const sp = new URLSearchParams();
      for (const [key, val] of Object.entries(href.query)) {
        if (val !== void 0 && val !== null) {
          sp.set(key, String(val));
        }
      }
      const qs = sp.toString();
      if (qs) search = `?${qs}`;
    }
    const rawHash = href.hash ?? "";
    const hash = rawHash ? rawHash.startsWith("#") ? rawHash : `#${rawHash}` : "";
    return `${pathname}${search}${hash}` || "#";
  }
  return "#";
}
function isExternalProtocol(href) {
  return /^(?:https?:|mailto:|tel:|sms:)/i.test(href);
}
function AppLink({
  prefetch = false,
  replace,
  scroll,
  shallow,
  nativeAnchor = false,
  onPointerEnter,
  onHoverHref,
  href,
  rel,
  target,
  ...props
}) {
  const { linkComponent: LinkAdapter } = chunkLP46OXU2_cjs.useDesignSystemConfig();
  const resolvedHref = resolveHrefString(href);
  const handlePointerEnter = react.useCallback(
    (e) => {
      if (onHoverHref && resolvedHref) {
        onHoverHref(resolvedHref);
      }
      onPointerEnter?.(e);
    },
    [resolvedHref, onHoverHref, onPointerEnter]
  );
  const safeRel = target === "_blank" ? rel ? Array.from(
    /* @__PURE__ */ new Set([
      ...rel.split(/\s+/).filter(Boolean),
      "noopener",
      "noreferrer"
    ])
  ).join(" ") : "noopener noreferrer" : rel;
  const shouldUseNativeAnchor = nativeAnchor || !LinkAdapter || isExternalProtocol(resolvedHref) || STATIC_NON_HTML_EXT_RE.test(resolvedHref) || target === "_blank";
  if (!shouldUseNativeAnchor && LinkAdapter) {
    return /* @__PURE__ */ jsxRuntime.jsx(
      LinkAdapter,
      {
        href: resolvedHref,
        prefetch,
        replace,
        scroll,
        shallow,
        rel: safeRel,
        target,
        onPointerEnter: handlePointerEnter,
        ...props
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsx(
    "a",
    {
      href: resolvedHref,
      rel: safeRel,
      target,
      onPointerEnter: handlePointerEnter,
      ...props
    }
  );
}
var AppLink_default = AppLink;

exports.AppLink = AppLink;
exports.AppLink_default = AppLink_default;
//# sourceMappingURL=chunk-JSIGHLTZ.cjs.map
