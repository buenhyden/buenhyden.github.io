"use client";
import { createContext, useMemo, useContext } from 'react';
import { jsx } from 'react/jsx-runtime';

var CONFIG_CONTEXT_SYMBOL = /* @__PURE__ */ Symbol.for(
  "@buenhyden/design-system/DesignSystemConfigContext"
);
function getConfigContextSingleton() {
  const g = globalThis;
  if (!g[CONFIG_CONTEXT_SYMBOL]) {
    g[CONFIG_CONTEXT_SYMBOL] = createContext({});
  }
  return g[CONFIG_CONTEXT_SYMBOL];
}
var DesignSystemConfigContext = getConfigContextSingleton();
function DesignSystemConfigProvider({
  linkComponent,
  navigationAdapter,
  children
}) {
  const value = useMemo(
    () => ({
      linkComponent,
      navigationAdapter
    }),
    [linkComponent, navigationAdapter]
  );
  return /* @__PURE__ */ jsx(DesignSystemConfigContext.Provider, { value, children });
}
function useDesignSystemConfig() {
  return useContext(DesignSystemConfigContext);
}
var DesignSystemConfig_default = DesignSystemConfigProvider;

export { DesignSystemConfigProvider, DesignSystemConfig_default, useDesignSystemConfig };
//# sourceMappingURL=chunk-WNMNBMMO.js.map
