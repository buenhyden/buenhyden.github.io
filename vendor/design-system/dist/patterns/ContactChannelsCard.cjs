"use client";
'use strict';

var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

function ChannelIcon({ kind }) {
  switch (kind) {
    case "email":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Mail, { className: "h-4 w-4 text-accent shrink-0" });
    case "phone":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Phone, { className: "h-4 w-4 text-accent shrink-0" });
    case "linkedin":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Briefcase, { className: "h-4 w-4 text-accent shrink-0" });
    case "github":
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Code2, { className: "h-4 w-4 text-accent shrink-0" });
    default:
      return /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Globe, { className: "h-4 w-4 text-accent shrink-0" });
  }
}
function ContactChannelsCard({
  kicker,
  heading,
  description,
  headerAction,
  channels,
  showPhone = true,
  copyLabel = "Copy",
  copiedLabel = "Copied",
  className = ""
}) {
  const [copiedId, setCopiedId] = react.useState(null);
  const visibleChannels = showPhone ? channels : channels.filter((c) => c.icon !== "phone" && c.id !== "phone");
  const handleCopy = async (id, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => prev === id ? null : prev);
      }, 1800);
    } catch {
    }
  };
  const copiedChannel = copiedId ? visibleChannels.find((c) => c.id === copiedId) : void 0;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "section",
    {
      className: `rounded-2xl border border-rim bg-canvas-subtle/45 p-6 shadow-none sm:p-8 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-start justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
            kicker && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs text-accent", children: kicker }),
            /* @__PURE__ */ jsxRuntime.jsx(
              "h2",
              {
                className: `${kicker ? "mt-2" : ""} break-keep font-serif text-[clamp(1.35rem,2.4vw,1.65rem)] font-semibold text-ink`,
                children: heading
              }
            )
          ] }),
          headerAction && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "shrink-0", children: headerAction })
        ] }),
        description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm", children: description }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { role: "status", "aria-live": "polite", className: "sr-only", children: copiedChannel ? `${copiedChannel.label} ${copiedLabel}` : "" }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-6 divide-y divide-rim border-t border-rim", children: visibleChannels.map((ch) => {
          const isCopied = copiedId === ch.id;
          return /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: "flex flex-col justify-between gap-3 py-4 first:pt-4 last:pb-0 sm:flex-row sm:items-center",
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-w-0 items-start gap-3", children: [
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rim bg-canvas/80 shrink-0", children: /* @__PURE__ */ jsxRuntime.jsx(ChannelIcon, { kind: ch.icon }) }),
                  /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-[11px] text-ink-muted", children: ch.label }),
                    /* @__PURE__ */ jsxRuntime.jsxs(
                      "a",
                      {
                        href: ch.href,
                        target: ch.external ? "_blank" : void 0,
                        rel: ch.external ? "noopener noreferrer" : void 0,
                        className: "mt-0.5 inline-flex items-center gap-1 font-mono text-xs font-medium text-ink transition-colors hover:text-accent tabular-nums sm:text-[13px]",
                        children: [
                          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: ch.displayValue }),
                          ch.external && /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5 text-accent shrink-0" })
                        ]
                      }
                    ),
                    ch.note && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-0.5 text-[11.5px] leading-relaxed text-ink-muted", children: ch.note })
                  ] })
                ] }),
                ch.copyValue && /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleCopy(ch.id, ch.copyValue),
                    className: "inline-flex min-h-9 items-center gap-1.5 self-start rounded-lg border border-rim bg-surface px-3 py-1.5 font-mono text-[11px] font-medium text-ink-secondary transition-colors hover:border-accent hover:text-ink sm:self-center whitespace-nowrap shrink-0",
                    children: isCopied ? /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Check, { className: "h-3 w-3 text-accent shrink-0" }),
                      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-ink", children: copiedLabel })
                    ] }) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Copy, { className: "h-3 w-3 shrink-0" }),
                      /* @__PURE__ */ jsxRuntime.jsx("span", { children: copyLabel })
                    ] })
                  }
                )
              ]
            },
            ch.id
          );
        }) })
      ]
    }
  );
}

exports.ContactChannelsCard = ContactChannelsCard;
//# sourceMappingURL=ContactChannelsCard.cjs.map
//# sourceMappingURL=ContactChannelsCard.cjs.map