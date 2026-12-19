"use client";
'use strict';

var chunkFOC2O7MR_cjs = require('./chunk-FOC2O7MR.cjs');
var react = require('react');
var jsxRuntime = require('react/jsx-runtime');

var THEME_CONTEXT_SYMBOL = /* @__PURE__ */ Symbol.for(
  "@buenhyden/design-system/DesignSystemThemeContext"
);
function getThemeContextSingleton() {
  const g = globalThis;
  if (!g[THEME_CONTEXT_SYMBOL]) {
    g[THEME_CONTEXT_SYMBOL] = react.createContext(null);
  }
  return g[THEME_CONTEXT_SYMBOL];
}
var DesignSystemThemeContext = getThemeContextSingleton();
function safeReadStorage(key) {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeWriteStorage(key, value) {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(key, value);
    }
  } catch {
  }
}
function safeRemoveStorage(key) {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(key);
    }
  } catch {
  }
}
function syncSingleColorSchemeMeta(content) {
  if (typeof document === "undefined") return;
  const metas = Array.from(
    document.querySelectorAll('meta[name="color-scheme"]')
  );
  if (metas.length === 0) return;
  metas[0].content = content;
  for (let i = 1; i < metas.length; i += 1) {
    metas[i].remove();
  }
}
function DesignSystemThemeProvider({
  defaultTheme = "light",
  defaultSkin = "blog",
  theme: controlledTheme,
  onThemeChange,
  skin: controlledSkin,
  onSkinChange,
  attribute,
  syncDocumentAttributes = false,
  storageKey,
  skinStorageKey,
  followSystem,
  followSystemPreference,
  syncColorSchemeMeta = false,
  warmOppositeLayersOnToggle = true,
  children
}) {
  const enableFollowSystem = followSystem ?? followSystemPreference ?? Boolean(storageKey);
  const [preference, setPreference] = react.useState(
    () => enableFollowSystem ? "system" : defaultTheme
  );
  const [systemTheme, setSystemTheme] = react.useState(defaultTheme);
  const [uncontrolledSkin, setUncontrolledSkin] = react.useState(defaultSkin);
  const shouldSyncDom = syncDocumentAttributes || Boolean(attribute) || Boolean(storageKey);
  const resolvedThemeAttr = attribute || "data-theme";
  react.useEffect(() => {
    if (typeof window === "undefined") return;
    if (controlledTheme !== void 0 && !skinStorageKey) return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const syncFromEnvironment = () => {
      const osTheme = mql.matches ? "dark" : "light";
      setSystemTheme(osTheme);
      if (controlledTheme === void 0) {
        if (storageKey) {
          const saved = safeReadStorage(storageKey);
          if (saved === "light" || saved === "dark") {
            setPreference(saved);
          } else if (enableFollowSystem) {
            setPreference("system");
          }
        } else if (enableFollowSystem) {
          const domAttr = document.documentElement.getAttribute(resolvedThemeAttr);
          if (domAttr === "light" || domAttr === "dark") {
            setPreference(domAttr === osTheme ? "system" : domAttr);
          }
        }
      }
      if (controlledSkin === void 0 && skinStorageKey) {
        const savedSkin = safeReadStorage(skinStorageKey);
        if (savedSkin === "blog" || savedSkin === "business" || savedSkin === "service") {
          setUncontrolledSkin(savedSkin);
        }
      }
    };
    const rafId = window.requestAnimationFrame(syncFromEnvironment);
    const handleSystemChange = (event) => {
      setSystemTheme(event.matches ? "dark" : "light");
    };
    const handleStorage = (event) => {
      if (storageKey && event.key === storageKey && controlledTheme === void 0) {
        if (event.newValue === "light" || event.newValue === "dark") {
          setPreference(event.newValue);
        } else if (enableFollowSystem) {
          setPreference("system");
        }
      } else if (skinStorageKey && event.key === skinStorageKey && controlledSkin === void 0) {
        if (event.newValue === "blog" || event.newValue === "business" || event.newValue === "service") {
          setUncontrolledSkin(event.newValue);
        }
      }
    };
    mql.addEventListener?.("change", handleSystemChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.cancelAnimationFrame(rafId);
      mql.removeEventListener?.("change", handleSystemChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, [
    controlledSkin,
    controlledTheme,
    enableFollowSystem,
    resolvedThemeAttr,
    skinStorageKey,
    storageKey
  ]);
  const activeTheme = controlledTheme ?? (preference === "system" ? systemTheme : preference);
  const activeSkin = controlledSkin ?? uncontrolledSkin;
  const setTheme = react.useCallback(
    (next) => {
      if (warmOppositeLayersOnToggle) {
        chunkFOC2O7MR_cjs.warmOppositeThemeLayers();
      }
      if (controlledTheme === void 0) {
        if (enableFollowSystem && next === systemTheme) {
          setPreference("system");
          if (storageKey) safeRemoveStorage(storageKey);
        } else {
          setPreference(next);
          if (storageKey) safeWriteStorage(storageKey, next);
        }
      }
      onThemeChange?.(next);
    },
    [
      controlledTheme,
      enableFollowSystem,
      onThemeChange,
      storageKey,
      systemTheme,
      warmOppositeLayersOnToggle
    ]
  );
  const toggleTheme = react.useCallback(() => {
    setTheme(activeTheme === "light" ? "dark" : "light");
  }, [activeTheme, setTheme]);
  const setSkin = react.useCallback(
    (next) => {
      if (controlledSkin === void 0) {
        setUncontrolledSkin(next);
        if (skinStorageKey) safeWriteStorage(skinStorageKey, next);
      }
      onSkinChange?.(next);
    },
    [controlledSkin, onSkinChange, skinStorageKey]
  );
  react.useEffect(() => {
    if (!shouldSyncDom || typeof document === "undefined") return;
    document.documentElement.setAttribute(resolvedThemeAttr, activeTheme);
    document.documentElement.setAttribute("data-skin", activeSkin);
    document.documentElement.style.colorScheme = activeTheme;
    if (syncColorSchemeMeta) {
      syncSingleColorSchemeMeta(
        controlledTheme === void 0 && preference === "system" ? "light dark" : activeTheme
      );
    }
  }, [
    activeSkin,
    activeTheme,
    controlledTheme,
    preference,
    resolvedThemeAttr,
    shouldSyncDom,
    syncColorSchemeMeta
  ]);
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
//# sourceMappingURL=chunk-4JKHSQ2Z.cjs.map
