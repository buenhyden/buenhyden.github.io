/**
 * `@buenhyden/design-system/patterns/useUrlSyncedFacetState`
 * Framework-independent hook synchronizing multi-axis filter / facet query state
 * (`topic`, `domain`, `year`, `link`, `q`, `page`, etc.) with the browser URL via
 * `window.history.replaceState` + `popstate` (or an optional `navigationAdapter`
 * provided by `<DesignSystemConfigProvider />`), automatically resetting `page` to `1`
 * whenever a non-page facet changes.
 */
declare function useUrlSyncedFacetState<T extends Record<string, string | number>>(defaults: T): {
    state: T;
    updateFacets: (patch: Partial<T>, resetPage?: boolean) => void;
    resetAllFacets: () => void;
};

export { useUrlSyncedFacetState };
