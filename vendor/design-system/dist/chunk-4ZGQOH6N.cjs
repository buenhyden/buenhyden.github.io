"use client";
'use strict';

var chunkUTEJSYDZ_cjs = require('./chunk-UTEJSYDZ.cjs');
var chunkJSIGHLTZ_cjs = require('./chunk-JSIGHLTZ.cjs');
var React = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var React__default = /*#__PURE__*/_interopDefault(React);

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
    chunkUTEJSYDZ_cjs.ModalDialogShell,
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
          chunkJSIGHLTZ_cjs.AppLink_default,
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
  const [privacyOpen, setPrivacyOpen] = React.useState(false);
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
                    chunkJSIGHLTZ_cjs.AppLink_default,
                    {
                      href: brandHref,
                      onHoverHref,
                      className: "inline-block font-serif text-xl font-semibold tracking-tight text-ink transition-opacity hover:opacity-80",
                      children: brandName
                    }
                  ),
                  ethosLines.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-3 max-w-sm break-keep text-xs leading-[1.85] text-ink-secondary sm:text-[13px]", children: ethosLines.map((line, idx) => /* @__PURE__ */ jsxRuntime.jsxs(React__default.default.Fragment, { children: [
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
                        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs", children: item.label })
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
                              className: "inline-flex min-h-6 items-center gap-1.5 text-ink-secondary transition-colors hover:text-ink whitespace-nowrap",
                              children: [
                                item.isSearchTrigger && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: "h-3 w-3 text-accent" }),
                                /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.label })
                              ]
                            }
                          ) : /* @__PURE__ */ jsxRuntime.jsx(
                            chunkJSIGHLTZ_cjs.AppLink_default,
                            {
                              href: item.href || "#",
                              onHoverHref,
                              className: item.emphasized ? "inline-flex min-h-6 items-center font-medium text-ink transition-colors hover:text-accent" : "inline-flex min-h-6 items-center text-ink-secondary transition-colors hover:text-ink",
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
                    chunkJSIGHLTZ_cjs.AppLink_default,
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
                  colophonLinks.map((link) => /* @__PURE__ */ jsxRuntime.jsxs(React__default.default.Fragment, { children: [
                    link.external ? /* @__PURE__ */ jsxRuntime.jsx(
                      "a",
                      {
                        href: link.href,
                        target: "_blank",
                        rel: "noopener noreferrer",
                        className: "inline-flex min-h-6 items-center font-mono text-xs text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
                        children: link.label
                      }
                    ) : /* @__PURE__ */ jsxRuntime.jsx(
                      chunkJSIGHLTZ_cjs.AppLink_default,
                      {
                        href: link.href,
                        onHoverHref,
                        className: "inline-flex min-h-6 items-center font-mono text-xs text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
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
                        className: "inline-flex min-h-6 items-center text-xs font-medium text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
                        children: privacyNotice.triggerLabel
                      }
                    ),
                    privacyNotice.fullPageHref && /* @__PURE__ */ jsxRuntime.jsxs(
                      chunkJSIGHLTZ_cjs.AppLink_default,
                      {
                        href: privacyNotice.fullPageHref,
                        onHoverHref,
                        className: "inline-flex min-h-6 items-center gap-0.5 font-mono text-xs text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0",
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
                      className: "inline-flex min-h-7 items-center gap-1 rounded-full border border-rim bg-canvas-subtle/50 px-3 py-1 font-mono text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap shrink-0",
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
//# sourceMappingURL=chunk-4ZGQOH6N.cjs.map
