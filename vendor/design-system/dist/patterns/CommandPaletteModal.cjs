"use client";
'use strict';

var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

function HighlightedMatch({
  text,
  query
}) {
  const clean = query.trim().replace(/^#/, "");
  if (!clean) return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: text });
  const idx = text.toLowerCase().indexOf(clean.toLowerCase());
  if (idx === -1) return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: text });
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    text.slice(0, idx),
    /* @__PURE__ */ jsxRuntime.jsx("mark", { className: "rounded-xs bg-accent-soft px-0.5 text-ink", children: text.slice(idx, idx + clean.length) }),
    text.slice(idx + clean.length)
  ] });
}
function CommandPaletteModal({
  open,
  onClose,
  query,
  onQueryChange,
  items,
  groups,
  onSelectItem,
  allScopeLabel = "All",
  placeholder = "Search documents, commands, or tags...",
  resetLabel = "Reset",
  recentSearches = [],
  recentLabel = "Recent",
  clearRecentLabel = "Clear",
  onSelectRecent,
  onRemoveRecent,
  onClearRecent,
  noResultsTitle = (q) => `No results found for \u201C${q}\u201D`,
  noResultsHint = "Try a broader keyword or reset the active scope filter.",
  emptyRecoverySlot,
  footerLeftHint = "\u2191\u2193 Navigate \xB7 \u21B5 Open \xB7 ESC Close",
  footerRightSummary,
  ariaLabel = "Command Search Palette"
}) {
  const [activeScope, setActiveScope] = react.useState("__all__");
  const [activeIndex, setActiveIndex] = react.useState(0);
  const dialogRef = react.useRef(null);
  const inputRef = react.useRef(null);
  const resultsRef = react.useRef(null);
  const onCloseRef = react.useRef(onClose);
  react.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  react.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);
  react.useEffect(() => {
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
  const filteredItems = react.useMemo(
    () => activeScope === "__all__" ? items : items.filter((item) => item.groupId === activeScope),
    [activeScope, items]
  );
  const safeActiveIndex = filteredItems.length === 0 ? 0 : Math.min(activeIndex, filteredItems.length - 1);
  react.useEffect(() => {
    if (!open || filteredItems.length === 0) return;
    const row = resultsRef.current?.querySelector(
      `[data-cmd-idx="${safeActiveIndex}"]`
    );
    row?.scrollIntoView({ block: "nearest" });
  }, [filteredItems.length, open, safeActiveIndex]);
  react.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex(
          (prev) => filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex(
          (prev) => filteredItems.length === 0 ? 0 : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      } else if (e.key === "Enter" && filteredItems[safeActiveIndex]) {
        e.preventDefault();
        onSelectItem(filteredItems[safeActiveIndex]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filteredItems, onSelectItem, open, safeActiveIndex]);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "dialog",
    {
      ref: dialogRef,
      "data-ds-no-print": "true",
      "aria-label": ariaLabel,
      ...{ closedby: "any" },
      className: "ds-native-modal mx-auto mt-16 mb-auto max-h-[78vh] w-[calc(100%-2rem)] max-w-2xl flex-col overflow-hidden rounded-2xl border border-rim bg-surface/96 p-0 text-ink shadow-elevation backdrop-blur-2xl sm:mt-22 open:flex",
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-3 border-b border-rim px-5 py-4", children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: "h-4 w-4 text-accent shrink-0" }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "input",
            {
              ref: inputRef,
              type: "search",
              value: query,
              autoCorrect: "off",
              autoCapitalize: "none",
              spellCheck: false,
              onChange: (e) => {
                onQueryChange(e.target.value);
                setActiveIndex(0);
              },
              placeholder,
              className: "w-full bg-transparent text-base text-ink placeholder:text-ink-muted focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            }
          ),
          query && /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                onQueryChange("");
                setActiveIndex(0);
                inputRef.current?.focus();
              },
              className: "rounded-md px-2 py-1 text-xs text-ink-muted hover:bg-surface-elevated hover:text-ink whitespace-nowrap shrink-0",
              children: resetLabel
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              "aria-label": "Close command palette",
              className: "inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rim text-ink-muted hover:bg-surface-elevated hover:text-ink shrink-0",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-3.5 w-3.5" })
            }
          )
        ] }),
        !query.trim() && recentSearches.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-rim bg-canvas-subtle/30 px-4 py-2", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "mr-1 inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted whitespace-nowrap", children: [
              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Clock, { className: "h-3 w-3 text-accent shrink-0" }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: recentLabel })
            ] }),
            recentSearches.map((term) => /* @__PURE__ */ jsxRuntime.jsxs(
              "span",
              {
                className: "inline-flex items-center rounded-lg border border-rim bg-surface text-xs text-ink-secondary",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        onSelectRecent?.(term);
                        onQueryChange(term);
                        setActiveIndex(0);
                        inputRef.current?.focus();
                      },
                      className: "px-2.5 py-1 hover:text-ink whitespace-nowrap",
                      children: term
                    }
                  ),
                  onRemoveRecent && /* @__PURE__ */ jsxRuntime.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => onRemoveRecent(term),
                      "aria-label": `Remove ${term}`,
                      className: "border-l border-rim px-1.5 py-1 text-ink-muted hover:text-ink",
                      children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "h-3 w-3" })
                    }
                  )
                ]
              },
              term
            ))
          ] }),
          onClearRecent && /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: onClearRecent,
              className: "font-mono text-[11px] text-ink-muted hover:text-ink whitespace-nowrap shrink-0",
              children: clearRecentLabel
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "nb-no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-rim bg-canvas-subtle/45 px-4 py-2", children: [
          { id: "__all__", label: allScopeLabel, count: items.length },
          ...groups.map((g) => ({
            id: g.id,
            label: g.label,
            count: items.filter((i) => i.groupId === g.id).length
          }))
        ].map((tab) => {
          const isActive = activeScope === tab.id;
          return /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                setActiveScope(tab.id);
                setActiveIndex(0);
              },
              className: `inline-flex min-h-7 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${isActive ? "bg-ink text-canvas" : "text-ink-secondary hover:bg-surface-elevated hover:text-ink"}`,
              children: [
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: tab.label }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: `font-mono text-[10.5px] tabular-nums ${isActive ? "opacity-80" : "text-ink-muted"}`,
                    children: tab.count
                  }
                )
              ]
            },
            tab.id
          );
        }) }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            ref: resultsRef,
            className: "flex-1 overflow-y-auto p-3 space-y-4",
            children: filteredItems.length === 0 ? /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "px-4 py-8 text-center space-y-5", children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-sm font-medium text-ink", children: noResultsTitle(query) }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs text-ink-muted", children: noResultsHint }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-4 flex justify-center", children: /* @__PURE__ */ jsxRuntime.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      onQueryChange("");
                      setActiveScope("__all__");
                      setActiveIndex(0);
                      inputRef.current?.focus();
                    },
                    className: "inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-canvas transition-opacity hover:opacity-90 whitespace-nowrap",
                    children: [
                      /* @__PURE__ */ jsxRuntime.jsx(lucideReact.RotateCcw, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntime.jsx("span", { children: resetLabel })
                    ]
                  }
                ) })
              ] }),
              emptyRecoverySlot && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "border-t border-rim pt-5 text-left", children: emptyRecoverySlot })
            ] }) : groups.map((group) => {
              const groupRows = filteredItems.filter(
                (i) => i.groupId === group.id
              );
              if (groupRows.length === 0) return null;
              return /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "px-3 pb-1.5 font-mono text-[11px] font-medium tracking-wider text-ink-muted", children: group.label }),
                /* @__PURE__ */ jsxRuntime.jsx("div", { className: "space-y-1", children: groupRows.map((item) => {
                  const flatIdx = filteredItems.findIndex(
                    (r) => r.id === item.id
                  );
                  const isSelected = flatIdx === safeActiveIndex;
                  return /* @__PURE__ */ jsxRuntime.jsxs(
                    "button",
                    {
                      type: "button",
                      "data-cmd-idx": flatIdx,
                      onMouseEnter: () => setActiveIndex(flatIdx),
                      onClick: () => onSelectItem(item),
                      className: `flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${isSelected ? "bg-accent-soft text-ink" : "text-ink-secondary hover:bg-surface-elevated/70 hover:text-ink"}`,
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex min-w-0 items-center gap-3", children: [
                          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "inline-flex text-accent shrink-0", children: item.icon ?? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.FileText, { className: "h-4 w-4" }) }),
                          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "truncate text-sm font-medium text-ink", children: /* @__PURE__ */ jsxRuntime.jsx(
                              HighlightedMatch,
                              {
                                text: item.title,
                                query
                              }
                            ) }),
                            item.subtitle && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "truncate text-xs text-ink-muted", children: /* @__PURE__ */ jsxRuntime.jsx(
                              HighlightedMatch,
                              {
                                text: item.subtitle,
                                query
                              }
                            ) })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
                          item.badge && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] tabular-nums text-ink-muted", children: item.badge }),
                          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpRight, { className: "h-3.5 w-3.5 text-ink-muted" })
                        ] })
                      ]
                    },
                    item.id
                  );
                }) })
              ] }, group.id);
            })
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-t border-rim bg-canvas/50 px-5 py-2.5 font-mono text-[11px] text-ink-muted", children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "hidden sm:inline", children: footerLeftHint }),
          footerRightSummary && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "tabular-nums", children: footerRightSummary })
        ] })
      ]
    }
  );
}

exports.CommandPaletteModal = CommandPaletteModal;
//# sourceMappingURL=CommandPaletteModal.cjs.map
//# sourceMappingURL=CommandPaletteModal.cjs.map