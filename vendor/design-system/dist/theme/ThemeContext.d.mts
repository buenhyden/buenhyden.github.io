import React from 'react';
import { ThemeMode, ThemeSkinId } from '../tokens.mjs';

interface DesignSystemThemeContextValue {
    theme: ThemeMode;
    setTheme: (next: ThemeMode) => void;
    toggleTheme: () => void;
    skin: ThemeSkinId;
    setSkin: (next: ThemeSkinId) => void;
}
interface DesignSystemThemeProviderProps {
    defaultTheme?: ThemeMode;
    defaultSkin?: ThemeSkinId;
    /** Controlled theme override */
    theme?: ThemeMode;
    onThemeChange?: (next: ThemeMode) => void;
    /** Controlled skin override */
    skin?: ThemeSkinId;
    onSkinChange?: (next: ThemeSkinId) => void;
    /** HTML attribute used for active theme mode (e.g. `"data-theme"`). Enables document attribute syncing when provided. */
    attribute?: string;
    /** Sync theme attribute, `data-skin`, and `documentElement.style.colorScheme` onto `document.documentElement` */
    syncDocumentAttributes?: boolean;
    /** Optional `localStorage` key enabling built-in theme persistence & cross-tab `storage` synchronization */
    storageKey?: string;
    /** Optional `localStorage` key for persisting `skin` */
    skinStorageKey?: string;
    /** Follow OS `prefers-color-scheme` changes and clear storage override when toggling back to OS preference */
    followSystem?: boolean;
    /** Alias for `followSystem` */
    followSystemPreference?: boolean;
    /** Post-hydration sync of single `<meta name="color-scheme">` tag (deduplicating extra tags if present) */
    syncColorSchemeMeta?: boolean;
    /** Automatically emit `warmOppositeThemeLayers()` when theme toggles */
    warmOppositeLayersOnToggle?: boolean;
    children: React.ReactNode;
}
/**
 * Pure domain-agnostic multi-site Theme & Skin provider for `@buenhyden/design-system`.
 * Uses a global Symbol singleton context so root and subpath imports always share one Context,
 * and supports both controlled mode and built-in Zero-FOUC persistence / OS `matchMedia` / cross-tab sync.
 */
declare function DesignSystemThemeProvider({ defaultTheme, defaultSkin, theme: controlledTheme, onThemeChange, skin: controlledSkin, onSkinChange, attribute, syncDocumentAttributes, storageKey, skinStorageKey, followSystem, followSystemPreference, syncColorSchemeMeta, warmOppositeLayersOnToggle, children, }: DesignSystemThemeProviderProps): React.JSX.Element;
declare function useDesignSystemTheme(): DesignSystemThemeContextValue;

export { type DesignSystemThemeContextValue, DesignSystemThemeProvider, type DesignSystemThemeProviderProps, useDesignSystemTheme };
