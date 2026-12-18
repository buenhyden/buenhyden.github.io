"use client";
'use strict';

var React3 = require('react');
var lucideReact = require('lucide-react');
var NextLink = require('next/link');
var jsxRuntime = require('react/jsx-runtime');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var React3__default = /*#__PURE__*/_interopDefault(React3);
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
  const handlePointerEnter = React3.useCallback(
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
function ModalDialogShell({
  open,
  onClose,
  title,
  kicker,
  description,
  closeLabel = "Close dialog",
  maxWidthClass = "max-w-xl",
  footerSlot,
  children
}) {
  const dialogRef = React3.useRef(null);
  const onCloseRef = React3.useRef(onClose);
  const titleId = React3.useId();
  React3.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  React3.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);
  React3.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = "";
      onCloseRef.current();
    };
    dialog.addEventListener("close", handleClose);
    const needsLightDismissFallback = typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype);
    if (!needsLightDismissFallback) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }
    let pressedOutside = false;
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    };
    const handlePointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "dialog",
    {
      ref: dialogRef,
      "data-ds-no-print": "true",
      "aria-labelledby": titleId,
      ...{ closedby: "any" },
      className: `ds-native-modal m-auto max-h-[84vh] w-[calc(100%-2rem)] ${maxWidthClass} flex-col overflow-hidden rounded-2xl border border-rim bg-surface/96 p-0 text-ink shadow-elevation backdrop-blur-2xl open:flex`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-start justify-between gap-4 border-b border-rim px-5 py-4 sm:px-6", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
            kicker && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs font-medium text-accent", children: kicker }),
            /* @__PURE__ */ jsxRuntime.jsx(
              "h2",
              {
                id: titleId,
                className: "mt-0.5 break-keep font-serif text-lg font-semibold text-ink sm:text-xl",
                children: title
              }
            ),
            description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs text-ink-secondary", children: description })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: () => dialogRef.current?.close(),
              "aria-label": closeLabel,
              className: "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rim bg-canvas-subtle/50 text-ink-muted transition-colors hover:text-ink shrink-0",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-4 w-4" })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 overflow-y-auto px-5 py-5 sm:px-6", children }),
        footerSlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-wrap items-center justify-end gap-2.5 border-t border-rim bg-canvas/50 px-5 py-3.5 sm:px-6", children: footerSlot })
      ]
    }
  );
}
function ContactIcon({
  kind
}) {
  switch (kind) {
    case "github":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Code2, { className: "h-3.5 w-3.5 text-accent shrink-0" });
    case "linkedin":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Briefcase, { className: "h-3.5 w-3.5 text-accent shrink-0" });
    case "email":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Mail, { className: "h-3.5 w-3.5 text-accent shrink-0" });
    case "rss":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Rss, { className: "h-3.5 w-3.5 text-accent shrink-0" });
    default:
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Globe, { className: "h-3.5 w-3.5 text-accent shrink-0" });
  }
}
function PrivacyModal({
  open,
  notice,
  onClose
}) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    ModalDialogShell,
    {
      open,
      onClose,
      kicker: notice.modalKicker,
      title: notice.modalTitle,
      description: notice.modalIntro,
      closeLabel: notice.closeLabel,
      maxWidthClass: "max-w-xl",
      footerSlot: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex w-full flex-wrap items-center justify-between gap-3", children: [
        notice.fullPageHref ? /* @__PURE__ */ jsxRuntime.jsxs(
          AppLink_default,
          {
            href: notice.fullPageHref,
            onClick: onClose,
            className: "inline-flex items-center gap-1 text-xs font-medium text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap",
            children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: notice.fullPageLabel || notice.triggerLabel }),
              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5 text-accent" })
            ]
          }
        ) : /* @__PURE__ */ jsxRuntime.jsx("span", {}),
        /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            onClick: onClose,
            className: "rounded-full bg-ink px-5 py-2 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap",
            children: notice.closeLabel
          }
        )
      ] }),
      children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: "space-y-4", children: notice.sections.map((sec) => /* @__PURE__ */ jsxRuntime.jsxs(
        "section",
        {
          className: "rounded-xl border border-rim bg-canvas-subtle/50 p-4 shadow-none sm:p-5",
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "break-keep text-xs font-semibold text-ink sm:text-sm", children: sec.title }),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1.5 text-xs leading-relaxed text-ink-secondary", children: sec.body })
          ]
        },
        sec.title
      )) })
    }
  );
}
function SiteFooter({
  brandName,
  brandHref = "/",
  ethosLines,
  contactLinks = [],
  sitemapGroups,
  copyrightText,
  citationNote,
  topButtonLabel = "Top",
  topButtonAriaLabel = "Back to top",
  onScrollTop,
  onHoverHref,
  privacyNotice,
  colophonLinks = [],
  businessInfo,
  containedPreview = false
}) {
  const [privacyOpen, setPrivacyOpen] = React3.useState(false);
  const handleTop = () => {
    if (onScrollTop) {
      onScrollTop();
      return;
    }
    if (typeof window !== "undefined") {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    }
  };
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      "footer",
      {
        className: `${containedPreview ? "rounded-2xl border border-rim bg-canvas-subtle/45 py-10" : "border-t border-rim bg-canvas-subtle/45 pt-14 pb-16"} text-ink-secondary`,
        children: /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: containedPreview ? "w-full px-5 sm:px-8" : "mx-auto w-full max-w-6xl px-4 sm:px-6",
            children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: containedPreview ? "" : "px-4 sm:px-6", children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "grid grid-cols-1 gap-10 lg:grid-cols-12", children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "lg:col-span-5", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    AppLink_default,
                    {
                      href: brandHref,
                      onHoverHref,
                      className: "inline-block font-serif text-xl font-semibold tracking-tight text-ink transition-opacity hover:opacity-80",
                      children: brandName
                    }
                  ),
                  ethosLines.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-3 max-w-sm break-keep text-xs leading-[1.85] text-ink-secondary sm:text-[13px]", children: ethosLines.map((line, idx) => /* @__PURE__ */ jsxRuntime.jsxs(React3__default.default.Fragment, { children: [
                    idx > 0 && /* @__PURE__ */ jsxRuntime.jsx("br", {}),
                    line
                  ] }, idx)) }),
                  contactLinks.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-5 flex flex-wrap items-center gap-2", children: contactLinks.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
                    "a",
                    {
                      href: item.href,
                      target: item.external ? "_blank" : void 0,
                      rel: item.external ? "noopener noreferrer" : void 0,
                      title: item.ariaLabel || item.label,
                      "aria-label": item.ariaLabel || item.label,
                      className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-rim bg-canvas-subtle/50 px-3 text-xs text-ink-secondary shadow-none transition-colors hover:border-accent hover:text-ink whitespace-nowrap",
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(ContactIcon, { kind: item.icon }),
                        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px]", children: item.label })
                      ]
                    },
                    item.id
                  )) })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "grid grid-cols-1 gap-8 sm:grid-cols-2 lg:col-span-7", children: sitemapGroups.map((group) => /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs font-semibold text-ink", children: group.heading }),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "ul",
                    {
                      className: group.twoColumnGrid ? "mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs" : "mt-3.5 space-y-2.5 text-xs",
                      children: group.items.map((item) => /* @__PURE__ */ jsxRuntime.jsx(
                        "li",
                        {
                          className: item.spanTwoColumns ? "col-span-2" : void 0,
                          children: item.onClick ? /* @__PURE__ */ jsxRuntime.jsxs(
                            "button",
                            {
                              type: "button",
                              onClick: item.onClick,
                              className: "inline-flex items-center gap-1.5 text-ink-secondary transition-colors hover:text-ink whitespace-nowrap",
                              children: [
                                item.isSearchTrigger && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: "h-3 w-3 text-accent" }),
                                /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.label })
                              ]
                            }
                          ) : /* @__PURE__ */ jsxRuntime.jsx(
                            AppLink_default,
                            {
                              href: item.href || "#",
                              onHoverHref,
                              className: item.emphasized ? "font-medium text-ink transition-colors hover:text-accent" : "text-ink-secondary transition-colors hover:text-ink",
                              children: item.label
                            }
                          )
                        },
                        item.label
                      ))
                    }
                  )
                ] }, group.heading)) })
              ] }),
              businessInfo && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-10 border-t border-rim pt-6 text-xs text-ink-muted", children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-x-3 gap-y-1.5", children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-semibold text-ink-secondary", children: businessInfo.companyName }),
                businessInfo.representative && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: businessInfo.representative })
                ] }),
                businessInfo.registrationNumber && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono tabular-nums", children: businessInfo.registrationNumber })
                ] }),
                businessInfo.ecommerceLicenseNumber && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: businessInfo.ecommerceLicenseNumber })
                ] }),
                businessInfo.address && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: businessInfo.address })
                ] }),
                businessInfo.supportEmail && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: businessInfo.supportEmail })
                ] }),
                businessInfo.termsHref && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", children: "\xB7" }),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    AppLink_default,
                    {
                      href: businessInfo.termsHref,
                      onHoverHref,
                      className: "underline hover:text-ink",
                      children: businessInfo.termsLabel || "Terms of Service"
                    }
                  )
                ] })
              ] }) }),
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-10 flex flex-col items-start justify-between gap-4 border-t border-rim pt-6 text-xs text-ink-muted sm:flex-row sm:items-center", children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-x-2 gap-y-1", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-ink-secondary tabular-nums", children: copyrightText }),
                  citationNote && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "hidden sm:inline", children: "\xB7" }),
                    /* @__PURE__ */ jsxRuntime.jsx("span", { children: citationNote })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-3 sm:gap-3.5 shrink-0", children: [
                  colophonLinks.map((link) => /* @__PURE__ */ jsxRuntime.jsxs(React3__default.default.Fragment, { children: [
                    link.external ? /* @__PURE__ */ jsxRuntime.jsx(
                      "a",
                      {
                        href: link.href,
                        target: "_blank",
                        rel: "noopener noreferrer",
                        className: "font-mono text-[11px] text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
                        children: link.label
                      }
                    ) : /* @__PURE__ */ jsxRuntime.jsx(
                      AppLink_default,
                      {
                        href: link.href,
                        onHoverHref,
                        className: "font-mono text-[11px] text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
                        children: link.label
                      }
                    ),
                    /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "text-rim", children: "\xB7" })
                  ] }, link.id)),
                  privacyNotice && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntime.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => setPrivacyOpen(true),
                        className: "text-xs font-medium text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
                        children: privacyNotice.triggerLabel
                      }
                    ),
                    privacyNotice.fullPageHref && /* @__PURE__ */ jsxRuntime.jsxs(
                      AppLink_default,
                      {
                        href: privacyNotice.fullPageHref,
                        onHoverHref,
                        className: "inline-flex items-center gap-0.5 font-mono text-[11px] text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
                        children: [
                          /* @__PURE__ */ jsxRuntime.jsx("span", { children: privacyNotice.fullPageLabel || "Page" }),
                          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3 w-3 text-accent" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntime.jsx("span", { "aria-hidden": "true", className: "text-rim", children: "|" })
                  ] }),
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: handleTop,
                      "aria-label": topButtonAriaLabel,
                      className: "inline-flex items-center gap-1 rounded-full border border-rim bg-canvas-subtle/50 px-3 py-1 font-mono text-[11px] font-medium text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap shrink-0",
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUp, { className: "h-3 w-3 text-accent" }),
                        /* @__PURE__ */ jsxRuntime.jsx("span", { children: topButtonLabel })
                      ]
                    }
                  )
                ] })
              ] })
            ] })
          }
        )
      }
    ),
    privacyNotice && /* @__PURE__ */ jsxRuntime.jsx(
      PrivacyModal,
      {
        open: privacyOpen,
        notice: privacyNotice,
        onClose: () => setPrivacyOpen(false)
      }
    )
  ] });
}

exports.SiteFooter = SiteFooter;
//# sourceMappingURL=SiteFooter.cjs.map
//# sourceMappingURL=SiteFooter.cjs.map