'use strict';

// design-system/theme/before-paint.ts
var MARUBURI_REGULAR_WOFF2_URL = "https://hangeul.pstatic.net/hangeul_static/webfont/MaruBuri/MaruBuri-Regular.woff2";
var MARUBURI_SEMIBOLD_WOFF2_URL = "https://hangeul.pstatic.net/hangeul_static/webfont/MaruBuri/MaruBuri-SemiBold.woff2";
var MARUBURI_FONT_FACE_CSS = `@font-face{font-family:"MaruBuri";src:url("${MARUBURI_REGULAR_WOFF2_URL}") format("woff2");font-weight:400;font-style:normal;font-display:swap;}@font-face{font-family:"MaruBuri";src:url("${MARUBURI_SEMIBOLD_WOFF2_URL}") format("woff2");font-weight:600;font-style:normal;font-display:swap;}`;
var DESIGN_SYSTEM_FONT_PRECONNECTS = [
  "https://hangeul.pstatic.net",
  "https://cdn.jsdelivr.net",
  "https://fonts.googleapis.com",
  "https://fonts.gstatic.com"
];
var PRETENDARD_CDN_STYLESHEET_URL = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";
var LATIN_MONO_CDN_STYLESHEET_URL = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=swap";
function escapeSingleQuotedJs(value) {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}
function createThemeInitScript(options = {}) {
  const storageKey = escapeSingleQuotedJs(
    options.storageKey ?? "buenhyden-ds-theme"
  );
  const skin = escapeSingleQuotedJs(
    options.skin ?? options.defaultSkin ?? "blog"
  );
  const skinStorageKey = options.skinStorageKey ? escapeSingleQuotedJs(options.skinStorageKey) : "";
  const attribute = escapeSingleQuotedJs(options.attribute ?? "data-theme");
  const defaultTheme = options.defaultTheme ?? "system";
  const skinSnippet = skinStorageKey ? `var sk=localStorage.getItem('${skinStorageKey}');if(sk!=='blog'&&sk!=='business'&&sk!=='service'){sk='${skin}';}d.setAttribute('data-skin',sk);` : `if(!d.getAttribute('data-skin')){d.setAttribute('data-skin','${skin}');}`;
  const fallbackExpr = defaultTheme === "light" || defaultTheme === "dark" ? `'${defaultTheme}'` : `(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')`;
  return `(function(){try{var d=document.documentElement;var saved=localStorage.getItem('${storageKey}');var resolved=(saved==='light'||saved==='dark')?saved:${fallbackExpr};d.setAttribute('${attribute}',resolved);d.style.colorScheme=resolved;${skinSnippet}}catch(e){}})();`;
}
var createBeforePaintThemeScript = createThemeInitScript;

exports.DESIGN_SYSTEM_FONT_PRECONNECTS = DESIGN_SYSTEM_FONT_PRECONNECTS;
exports.LATIN_MONO_CDN_STYLESHEET_URL = LATIN_MONO_CDN_STYLESHEET_URL;
exports.MARUBURI_FONT_FACE_CSS = MARUBURI_FONT_FACE_CSS;
exports.MARUBURI_REGULAR_WOFF2_URL = MARUBURI_REGULAR_WOFF2_URL;
exports.MARUBURI_SEMIBOLD_WOFF2_URL = MARUBURI_SEMIBOLD_WOFF2_URL;
exports.PRETENDARD_CDN_STYLESHEET_URL = PRETENDARD_CDN_STYLESHEET_URL;
exports.createBeforePaintThemeScript = createBeforePaintThemeScript;
exports.createThemeInitScript = createThemeInitScript;
//# sourceMappingURL=chunk-PLCVUSQY.cjs.map
