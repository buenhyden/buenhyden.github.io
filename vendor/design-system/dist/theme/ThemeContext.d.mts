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
    /** Sync theme attribute and `data-skin` onto `document.documentElement` */
    syncDocumentAttributes?: boolean;
    children: React.ReactNode;
}
/**
 * Pure domain-agnostic multi-site Theme & Skin provider for `@buenhyden/design-system`.
 * Zero hardcoded blog strings, zero IndexedDB calls.
 */
declare function DesignSystemThemeProvider({ defaultTheme, defaultSkin, theme: controlledTheme, onThemeChange, skin: controlledSkin, onSkinChange, attribute, syncDocumentAttributes, children, }: DesignSystemThemeProviderProps): React.JSX.Element;
declare function useDesignSystemTheme(): DesignSystemThemeContextValue;

export { type DesignSystemThemeContextValue, DesignSystemThemeProvider, type DesignSystemThemeProviderProps, useDesignSystemTheme };
