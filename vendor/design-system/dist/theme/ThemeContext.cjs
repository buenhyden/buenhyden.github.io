"use client";
'use strict';

var react = require('react');
var jsxRuntime = require('react/jsx-runtime');

var DesignSystemThemeContext = react.createContext(null);
function DesignSystemThemeProvider({
  defaultTheme = "light",
  defaultSkin = "blog",
  theme: controlledTheme,
  onThemeChange,
  skin: controlledSkin,
  onSkinChange,
  attribute,
  syncDocumentAttributes = false,
  children
}) {
  const [uncontrolledTheme, setUncontrolledTheme] = react.useState(defaultTheme);
  const [uncontrolledSkin, setUncontrolledSkin] = react.useState(defaultSkin);
  const activeTheme = controlledTheme ?? uncontrolledTheme;
  const activeSkin = controlledSkin ?? uncontrolledSkin;
  const shouldSyncDom = syncDocumentAttributes || Boolean(attribute);
  const resolvedThemeAttr = attribute || "data-theme";
  const setTheme = react.useCallback(
    (next) => {
      if (controlledTheme === void 0) {
        setUncontrolledTheme(next);
      }
      onThemeChange?.(next);
    },
    [controlledTheme, onThemeChange]
  );
  const toggleTheme = react.useCallback(() => {
    setTheme(activeTheme === "light" ? "dark" : "light");
  }, [activeTheme, setTheme]);
  const setSkin = react.useCallback(
    (next) => {
      if (controlledSkin === void 0) {
        setUncontrolledSkin(next);
      }
      onSkinChange?.(next);
    },
    [controlledSkin, onSkinChange]
  );
  react.useEffect(() => {
    if (!shouldSyncDom || typeof document === "undefined") return;
    document.documentElement.setAttribute(resolvedThemeAttr, activeTheme);
    document.documentElement.setAttribute("data-skin", activeSkin);
  }, [activeTheme, activeSkin, resolvedThemeAttr, shouldSyncDom]);
  const value = react.useMemo(
    () => ({
      theme: activeTheme,
      setTheme,
      toggleTheme,
      skin: activeSkin,
      setSkin
    }),
    [activeTheme, setTheme, toggleTheme, activeSkin, setSkin]
  );
  return /* @__PURE__ */ jsxRuntime.jsx(DesignSystemThemeContext.Provider, { value, children });
}
function useDesignSystemTheme() {
  const ctx = react.useContext(DesignSystemThemeContext);
  if (!ctx) {
    return {
      theme: "light",
      setTheme: () => {
      },
      toggleTheme: () => {
      },
      skin: "blog",
      setSkin: () => {
      }
    };
  }
  return ctx;
}

exports.DesignSystemThemeProvider = DesignSystemThemeProvider;
exports.useDesignSystemTheme = useDesignSystemTheme;
//# sourceMappingURL=ThemeContext.cjs.map
//# sourceMappingURL=ThemeContext.cjs.map