'use strict';

Object.defineProperty(exports, '__esModule', { value: true });

// design-system/tailwind.preset.ts
var buenhydenTailwindPreset = {
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        canvas: "var(--nb-canvas)",
        "canvas-subtle": "var(--nb-canvas-subtle)",
        surface: "var(--nb-surface)",
        "surface-elevated": "var(--nb-surface-elevated)",
        ink: "var(--nb-ink)",
        "ink-secondary": "var(--nb-ink-secondary)",
        "ink-muted": "var(--nb-ink-muted)",
        accent: "var(--nb-accent)",
        "accent-soft": "var(--nb-accent-soft)",
        category: "var(--nb-category-accent)",
        "category-soft": "var(--nb-category-soft)",
        rim: "var(--nb-rim)"
      },
      boxShadow: {
        elevation: "var(--nb-elevation)"
      },
      fontFamily: {
        serif: [
          "var(--font-noto-serif-kr)",
          "Georgia",
          "Cambria",
          "serif"
        ],
        sans: [
          "var(--font-plus-jakarta)",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Apple SD Gothic Neo"',
          '"Pretendard"',
          '"Noto Sans KR"',
          "sans-serif"
        ],
        mono: [
          "var(--font-jetbrains-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "monospace"
        ]
      }
    }
  }
};
var tailwind_preset_default = buenhydenTailwindPreset;

exports.buenhydenTailwindPreset = buenhydenTailwindPreset;
exports.default = tailwind_preset_default;
//# sourceMappingURL=tailwind.preset.cjs.map
//# sourceMappingURL=tailwind.preset.cjs.map