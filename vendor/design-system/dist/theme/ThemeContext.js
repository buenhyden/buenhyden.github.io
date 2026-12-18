"use client";
import { createContext, useState, useCallback, useEffect, useMemo, useContext } from 'react';
import { jsx } from 'react/jsx-runtime';

var DesignSystemThemeContext = createContext(null);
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
  const [uncontrolledTheme, setUncontrolledTheme] = useState(defaultTheme);
  const [uncontrolledSkin, setUncontrolledSkin] = useState(defaultSkin);
  const activeTheme = controlledTheme ?? uncontrolledTheme;
  const activeSkin = controlledSkin ?? uncontrolledSkin;
  const shouldSyncDom = syncDocumentAttributes || Boolean(attribute);
  const resolvedThemeAttr = attribute || "data-theme";
  const setTheme = useCallback(
    (next) => {
      if (controlledTheme === void 0) {
        setUncontrolledTheme(next);
      }
      onThemeChange?.(next);
    },
    [controlledTheme, onThemeChange]
  );
  const toggleTheme = useCallback(() => {
    setTheme(activeTheme === "light" ? "dark" : "light");
  }, [activeTheme, setTheme]);
  const setSkin = useCallback(
    (next) => {
      if (controlledSkin === void 0) {
        setUncontrolledSkin(next);
      }
      onSkinChange?.(next);
    },
    [controlledSkin, onSkinChange]
  );
  useEffect(() => {
    if (!shouldSyncDom || typeof document === "undefined") return;
    document.documentElement.setAttribute(resolvedThemeAttr, activeTheme);
    document.documentElement.setAttribute("data-skin", activeSkin);
  }, [activeTheme, activeSkin, resolvedThemeAttr, shouldSyncDom]);
  const value = useMemo(
    () => ({
      theme: activeTheme,
      setTheme,
      toggleTheme,
      skin: activeSkin,
      setSkin
    }),
    [activeTheme, setTheme, toggleTheme, activeSkin, setSkin]
  );
  return /* @__PURE__ */ jsx(DesignSystemThemeContext.Provider, { value, children });
}
function useDesignSystemTheme() {
  const ctx = useContext(DesignSystemThemeContext);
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

export { DesignSystemThemeProvider, useDesignSystemTheme };
//# sourceMappingURL=ThemeContext.js.map
//# sourceMappingURL=ThemeContext.js.map