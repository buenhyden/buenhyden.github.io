'use strict';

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
        rim: "var(--nb-rim)",
        "control-border": "var(--nb-control-border)",
        info: "var(--nb-info)",
        "info-soft": "var(--nb-info-soft)",
        "info-rim": "var(--nb-info-rim)",
        success: "var(--nb-success)",
        "success-soft": "var(--nb-success-soft)",
        "success-rim": "var(--nb-success-rim)",
        warning: "var(--nb-warning)",
        "warning-soft": "var(--nb-warning-soft)",
        "warning-rim": "var(--nb-warning-rim)",
        danger: "var(--nb-danger)",
        "danger-soft": "var(--nb-danger-soft)",
        "danger-rim": "var(--nb-danger-rim)",
        error: "var(--nb-error, var(--nb-danger))"
      },
      boxShadow: {
        elevation: "var(--nb-elevation)"
      },
      fontFamily: {
        serif: [
          "var(--font-serif)",
          '"DS-Latin-Serif"',
          '"Newsreader"',
          '"MaruBuri"',
          '"AppleMyungjo"',
          "Georgia",
          "serif"
        ],
        sans: [
          "var(--font-sans)",
          '"Pretendard Variable"',
          '"Pretendard"',
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "sans-serif"
        ],
        mono: [
          "var(--font-mono)",
          '"JetBrains Mono"',
          '"Fira Code"',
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
exports.tailwind_preset_default = tailwind_preset_default;
//# sourceMappingURL=chunk-MNQ2HD5V.cjs.map
