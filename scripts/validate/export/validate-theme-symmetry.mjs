import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * validate-theme-symmetry
 *
 * Enforces the WEB-0006 / DESIGN.md "Token Symmetry Contract": every themed
 * semantic token must be legible in both the light (`:root`) and dark (`.dark`)
 * scopes. The check is reference-aware, not a naive existence diff, because many
 * `:root`-only tokens are legitimately theme-invariant:
 *
 *   - Non-color tokens (radius, header height, font, transition) are invariant.
 *   - Alias tokens whose value is a pure `var()` reference (e.g.
 *     `--card: rgb(var(--panel))`) inherit theming from the referenced
 *     primitive, which is itself defined in both scopes.
 *
 * A violation is therefore:
 *   1. A `.dark`-only token (no light base), OR
 *   2. A `:root`-only token whose value is a LITERAL color (raw RGB triple, hex,
 *      or a color function with literal args) — meaning dark mode has no override.
 */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GLOBALS_CSS = path.resolve(__dirname, "../../../src/app/globals.css");

// Tokens allowed to hold a single-scope literal color because they are an
// explicit light/dark pair consumed conditionally, not a themed token.
const LITERAL_PAIR_ALLOWLIST = new Set(["--shiki-light-bg", "--shiki-dark-bg"]);

const SCOPE_OPENERS = [
  { key: "root", test: (line) => /^:root\s*\{/.test(line) },
  { key: "dark", test: (line) => /^\.dark\s*\{/.test(line) },
];

/**
 * Parse `:root` and `.dark` custom-property declarations into two maps.
 * Uses line-based scope tracking closing on a `}` at the start of a line, which
 * matches this codebase's flat, non-nested theme-scope layout.
 *
 * @param {string} css
 * @returns {{ root: Map<string, string>, dark: Map<string, string> }}
 */
export function parseThemeScopes(css) {
  const scopes = { root: new Map(), dark: new Map() };
  let current = null;

  for (const rawLine of css.split("\n")) {
    const line = rawLine.trim();

    const opener = SCOPE_OPENERS.find((s) => s.test(line));
    if (opener) {
      current = opener.key;
      continue;
    }

    if (current && line === "}") {
      current = null;
      continue;
    }

    if (current) {
      const match = line.match(/^(--[a-z0-9-]+)\s*:\s*(.+?);?\s*$/i);
      if (match) {
        scopes[current].set(match[1], match[2].trim());
      }
    }
  }

  return scopes;
}

/**
 * True when a CSS value is a literal color rather than a `var()` reference or a
 * non-color value.
 *
 * @param {string} value
 * @returns {boolean}
 */
export function isLiteralColor(value) {
  const v = value.trim();

  // Pure/partial reference: theming comes from the referenced token.
  if (/var\(\s*--/.test(v)) return false;

  // Hex color.
  if (/#[0-9a-fA-F]{3,8}\b/.test(v)) return true;

  // Color function with literal arguments.
  if (/\b(oklch|oklab|hsl|hsla|rgb|rgba|lab|lch|hwb|color)\s*\(/.test(v)) {
    return true;
  }

  // Raw space-separated RGB(A) triple convention (e.g. "250 249 245").
  if (/^\d{1,3}\s+\d{1,3}\s+\d{1,3}(\s*\/\s*[\d.]+%?)?$/.test(v)) return true;

  return false;
}

/**
 * @param {string} css
 * @returns {{ violations: Array<{ token: string, scope: "root" | "dark", reason: string }> }}
 */
export function analyzeThemeSymmetry(css) {
  const { root, dark } = parseThemeScopes(css);
  const violations = [];

  for (const token of dark.keys()) {
    if (!root.has(token)) {
      violations.push({
        token,
        scope: "dark",
        reason: "defined in .dark but missing from :root (no light base)",
      });
    }
  }

  for (const [token, value] of root.entries()) {
    if (dark.has(token)) continue;
    if (LITERAL_PAIR_ALLOWLIST.has(token)) continue;
    if (isLiteralColor(value)) {
      violations.push({
        token,
        scope: "root",
        reason: `defined only in :root with literal color "${value}" (no dark override)`,
      });
    }
  }

  return { violations };
}

function main() {
  if (!fs.existsSync(GLOBALS_CSS)) {
    console.error(`[FATAL] globals.css not found at ${GLOBALS_CSS}`);
    process.exit(1);
  }

  const css = fs.readFileSync(GLOBALS_CSS, "utf8");
  const { violations } = analyzeThemeSymmetry(css);

  if (violations.length > 0) {
    console.error("\n--- Theme Token Symmetry Violations ---");
    violations.forEach((v) =>
      console.error(`  ${v.token} (${v.scope}): ${v.reason}`),
    );
    console.error(
      `\nValidation FAILED: ${violations.length} token symmetry violation(s).`,
    );
    process.exit(1);
  }

  console.log("Validation PASSED: theme token symmetry contract satisfied.");
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (invokedDirectly) main();
