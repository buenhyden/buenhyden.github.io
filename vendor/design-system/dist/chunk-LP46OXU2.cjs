"use client";
'use strict';

var react = require('react');
var jsxRuntime = require('react/jsx-runtime');

var CONFIG_CONTEXT_SYMBOL = /* @__PURE__ */ Symbol.for(
  "@buenhyden/design-system/DesignSystemConfigContext"
);
function getConfigContextSingleton() {
  const g = globalThis;
  if (!g[CONFIG_CONTEXT_SYMBOL]) {
    g[CONFIG_CONTEXT_SYMBOL] = react.createContext({});
  }
  return g[CONFIG_CONTEXT_SYMBOL];
}
var DesignSystemConfigContext = getConfigContextSingleton();
function DesignSystemConfigProvider({
  linkComponent,
  navigationAdapter,
  children
}) {
  const value = react.useMemo(
    () => ({
      linkComponent,
      navigationAdapter
    }),
    [linkComponent, navigationAdapter]
  );
  return /* @__PURE__ */ jsxRuntime.jsx(DesignSystemConfigContext.Provider, { value, children });
}
function useDesignSystemConfig() {
  return react.useContext(DesignSystemConfigContext);
}
var DesignSystemConfig_default = DesignSystemConfigProvider;

exports.DesignSystemConfigProvider = DesignSystemConfigProvider;
exports.DesignSystemConfig_default = DesignSystemConfig_default;
exports.useDesignSystemConfig = useDesignSystemConfig;
//# sourceMappingURL=chunk-LP46OXU2.cjs.map
