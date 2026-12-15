import { describe, expect, it } from "vitest";

import { analyzeThemeSymmetry } from "../../../scripts/validate/export/validate-theme-symmetry.mjs";

/**
 * Reference-aware token symmetry contract (WEB-0006 / DESIGN.md).
 *
 * A token defined only in `:root` is a violation ONLY when its value is a
 * literal color (raw RGB triple / hex / oklch / literal rgb()). A `:root`-only
 * token is compliant when its value is a pure `var()` reference to a themed
 * primitive, or a non-color value (length, duration, easing, font). A token
 * defined only in `.dark` is always a violation (no light base).
 */
const fixtureCss = `
:root {
  --radius: 0.5rem;
  --header-height: 4rem;
  --font-display: "Newsreader", serif;
  --transition-base: 200ms cubic-bezier(0.4, 0, 0.2, 1);
  --surface: 250 249 245;
  --panel: 255 255 255;
  --card: rgb(var(--panel));
  --card-foreground: var(--panel-foreground);
  --secondary: rgb(var(--surface));
  --rogue: 10 20 30;
  --shiki-light-bg: #ffffff;
  --shiki-dark-bg: #1e1e1e;
}
.dark {
  --surface: 24 23 21;
  --panel: 30 30 30;
  --ghost: 1 2 3;
}
`;

function violatingTokens(css: string): string[] {
  return analyzeThemeSymmetry(css).violations.map(
    (v: { token: string }) => v.token,
  );
}

describe("analyzeThemeSymmetry — reference-aware token symmetry", () => {
  it("flags a :root-only token with a literal color value", () => {
    expect(violatingTokens(fixtureCss)).toContain("--rogue");
  });

  it("flags a .dark-only token (missing light base)", () => {
    expect(violatingTokens(fixtureCss)).toContain("--ghost");
  });

  it("does not flag :root-only aliases that reference themed primitives", () => {
    const tokens = violatingTokens(fixtureCss);
    expect(tokens).not.toContain("--card");
    expect(tokens).not.toContain("--card-foreground");
    expect(tokens).not.toContain("--secondary");
  });

  it("does not flag theme-invariant non-color tokens", () => {
    const tokens = violatingTokens(fixtureCss);
    expect(tokens).not.toContain("--radius");
    expect(tokens).not.toContain("--header-height");
    expect(tokens).not.toContain("--font-display");
    expect(tokens).not.toContain("--transition-base");
  });

  it("does not flag the intentional shiki light/dark literal pair", () => {
    const tokens = violatingTokens(fixtureCss);
    expect(tokens).not.toContain("--shiki-light-bg");
    expect(tokens).not.toContain("--shiki-dark-bg");
  });

  it("does not flag tokens defined symmetrically in both scopes", () => {
    const tokens = violatingTokens(fixtureCss);
    expect(tokens).not.toContain("--surface");
    expect(tokens).not.toContain("--panel");
  });

  it("reports exactly the two genuine violations for the fixture", () => {
    expect(violatingTokens(fixtureCss).sort()).toEqual(["--ghost", "--rogue"]);
  });
});
