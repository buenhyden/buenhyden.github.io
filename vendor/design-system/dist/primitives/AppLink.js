"use client";
import { useCallback } from 'react';
import NextLink from 'next/link';
import { jsx } from 'react/jsx-runtime';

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
  const handlePointerEnter = useCallback(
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
  return /* @__PURE__ */ jsx(
    NextLink,
    {
      prefetch,
      href,
      onPointerEnter: handlePointerEnter,
      ...props
    }
  );
}
var AppLink_default = AppLink;

export { AppLink, AppLink_default as default };
//# sourceMappingURL=AppLink.js.map
//# sourceMappingURL=AppLink.js.map