"use client";
'use strict';

var react = require('react');
var navigation = require('next/navigation');

var DS_FACET_EVENT = "buenhyden:urlchange";
function subscribeFacetSearch(onChange) {
  if (typeof window === "undefined") return () => {
  };
  window.addEventListener("popstate", onChange);
  window.addEventListener(DS_FACET_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(DS_FACET_EVENT, onChange);
  };
}
function useUrlSyncedFacetState(defaults) {
  const pathname = navigation.usePathname();
  const nextSearchParams = navigation.useSearchParams();
  const liveSearch = react.useSyncExternalStore(
    subscribeFacetSearch,
    () => typeof window === "undefined" ? null : window.location.search,
    () => null
  );
  const effectiveSearchString = liveSearch !== null ? liveSearch : nextSearchParams.toString();
  const state = react.useMemo(() => {
    const sp = new URLSearchParams(effectiveSearchString);
    const next = { ...defaults };
    Object.keys(defaults).forEach((key) => {
      const raw = sp.get(String(key));
      if (raw !== null && raw !== "") {
        next[key] = typeof defaults[key] === "number" ? Number.isFinite(Number(raw)) ? Number(raw) : defaults[key] : raw;
      }
    });
    return next;
  }, [defaults, effectiveSearchString]);
  const updateFacets = react.useCallback(
    (patch, resetPage = true) => {
      const sp = new URLSearchParams(effectiveSearchString);
      const merged = resetPage && !("page" in patch) ? { ...patch, page: 1 } : patch;
      Object.entries(merged).forEach(([k, v]) => {
        const defVal = defaults[k];
        if (v === void 0 || v === "" || v === "all" || v === "All" || v === defVal) {
          sp.delete(k);
        } else {
          sp.set(k, String(v));
        }
      });
      const qs = sp.toString();
      const nextUrl = `${pathname}${qs ? `?${qs}` : ""}`;
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", nextUrl);
        window.dispatchEvent(new Event(DS_FACET_EVENT));
      }
    },
    [defaults, effectiveSearchString, pathname]
  );
  const resetAllFacets = react.useCallback(() => {
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", pathname);
      window.dispatchEvent(new Event(DS_FACET_EVENT));
    }
  }, [pathname]);
  return { state, updateFacets, resetAllFacets };
}

exports.useUrlSyncedFacetState = useUrlSyncedFacetState;
//# sourceMappingURL=useUrlSyncedFacetState.cjs.map
//# sourceMappingURL=useUrlSyncedFacetState.cjs.map