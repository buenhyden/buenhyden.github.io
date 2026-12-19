import { ThemeSkinId } from '../tokens.mjs';

/**
 * `@buenhyden/design-system/theme/before-paint`
 * Pure isomorphic (Server-Component safe) Zero-FOUC theme bootstrap script builder
 * and verified optical font CDN constants (`MaruBuri` WOFF2, `Pretendard Variable`,
 * `Newsreader` + `JetBrains Mono`).
 *
 * IMPORTANT (React 19 Hydration Contract):
 * `createThemeInitScript()` sets `data-theme`, `data-skin`, and
 * `document.documentElement.style.colorScheme` before first paint WITHOUT mutating
 * `<meta name="color-scheme">` in `<head>`, preventing React 19 head reconciliation mismatches.
 */

declare const MARUBURI_REGULAR_WOFF2_URL = "https://hangeul.pstatic.net/hangeul_static/webfont/MaruBuri/MaruBuri-Regular.woff2";
declare const MARUBURI_SEMIBOLD_WOFF2_URL = "https://hangeul.pstatic.net/hangeul_static/webfont/MaruBuri/MaruBuri-SemiBold.woff2";
/**
 * Minified `@font-face` declarations for Naver MaruBuri (400 Regular & 600 SemiBold)
 * backed by live HTTP 200 WOFF2 endpoints (`font-display: swap`).
 */
declare const MARUBURI_FONT_FACE_CSS = "@font-face{font-family:\"MaruBuri\";src:url(\"https://hangeul.pstatic.net/hangeul_static/webfont/MaruBuri/MaruBuri-Regular.woff2\") format(\"woff2\");font-weight:400;font-style:normal;font-display:swap;}@font-face{font-family:\"MaruBuri\";src:url(\"https://hangeul.pstatic.net/hangeul_static/webfont/MaruBuri/MaruBuri-SemiBold.woff2\") format(\"woff2\");font-weight:600;font-style:normal;font-display:swap;}";
declare const DESIGN_SYSTEM_FONT_PRECONNECTS: readonly ["https://hangeul.pstatic.net", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com", "https://fonts.gstatic.com"];
declare const PRETENDARD_CDN_STYLESHEET_URL = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";
declare const LATIN_MONO_CDN_STYLESHEET_URL = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=swap";
interface ThemeInitScriptOptions {
    storageKey?: string;
    skin?: ThemeSkinId;
    /** Alias for `skin` */
    defaultSkin?: ThemeSkinId;
    skinStorageKey?: string;
    attribute?: string;
    defaultTheme?: 'system' | 'light' | 'dark';
}
/**
 * Generates a compact, synchronous inline `<head>` script string that applies
 * `data-theme`, `data-skin`, and `documentElement.style.colorScheme` before first paint.
 * Safe in Server Components (`layout.tsx`) and React 19 (never mutates `<meta>` nodes).
 */
declare function createThemeInitScript(options?: ThemeInitScriptOptions): string;
/** Alias for `createThemeInitScript` (matching `hy-business.web` before-paint contract) */
declare const createBeforePaintThemeScript: typeof createThemeInitScript;

export { DESIGN_SYSTEM_FONT_PRECONNECTS, LATIN_MONO_CDN_STYLESHEET_URL, MARUBURI_FONT_FACE_CSS, MARUBURI_REGULAR_WOFF2_URL, MARUBURI_SEMIBOLD_WOFF2_URL, PRETENDARD_CDN_STYLESHEET_URL, type ThemeInitScriptOptions, createBeforePaintThemeScript, createThemeInitScript };
