"use client";
'use strict';

var chunkLP46OXU2_cjs = require('./chunk-LP46OXU2.cjs');
var react = require('react');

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
  const { navigationAdapter } = chunkLP46OXU2_cjs.useDesignSystemConfig();
  const defaultsKey = JSON.stringify(defaults);
  const stableDefaults = react.useMemo(
    () => JSON.parse(defaultsKey),
    [defaultsKey]
  );
  const liveSearch = react.useSyncExternalStore(
    subscribeFacetSearch,
    () => {
      if (navigationAdapter?.getSearch) return navigationAdapter.getSearch();
      return typeof window === "undefined" ? "" : window.location.search;
    },
    () => ""
  );
  const livePathname = react.useSyncExternalStore(
    subscribeFacetSearch,
    () => {
      if (navigationAdapter?.getPathname) return navigationAdapter.getPathname();
      return typeof window === "undefined" ? "/" : window.location.pathname;
    },
    () => "/"
  );
  const state = react.useMemo(() => {
    const sp = new URLSearchParams(liveSearch);
    const next = { ...stableDefaults };
    Object.keys(stableDefaults).forEach((key) => {
      const raw = sp.get(String(key));
      if (raw !== null && raw !== "") {
        next[key] = typeof stableDefaults[key] === "number" ? Number.isFinite(Number(raw)) ? Number(raw) : stableDefaults[key] : raw;
      }
    });
    return next;
  }, [stableDefaults, liveSearch]);
  const updateFacets = react.useCallback(
    (patch, resetPage = true) => {
      const sp = new URLSearchParams(liveSearch);
      const merged = resetPage && !("page" in patch) ? { ...patch, page: 1 } : patch;
      Object.entries(merged).forEach(([k, v]) => {
        const defVal = stableDefaults[k];
        if (v === void 0 || v === "" || v === "all" || v === "All" || v === defVal) {
          sp.delete(k);
        } else {
          sp.set(k, String(v));
        }
      });
      const qs = sp.toString();
      const nextUrl = `${livePathname}${qs ? `?${qs}` : ""}`;
      if (navigationAdapter?.replaceUrl) {
        navigationAdapter.replaceUrl(nextUrl);
      } else if (typeof window !== "undefined") {
        window.history.replaceState(null, "", nextUrl);
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(DS_FACET_EVENT));
      }
    },
    [stableDefaults, livePathname, liveSearch, navigationAdapter]
  );
  const resetAllFacets = react.useCallback(() => {
    if (navigationAdapter?.replaceUrl) {
      navigationAdapter.replaceUrl(livePathname);
    } else if (typeof window !== "undefined") {
      window.history.replaceState(null, "", livePathname);
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(DS_FACET_EVENT));
    }
  }, [livePathname, navigationAdapter]);
  return { state, updateFacets, resetAllFacets };
}

exports.useUrlSyncedFacetState = useUrlSyncedFacetState;
//# sourceMappingURL=chunk-IB6ROLN6.cjs.map
