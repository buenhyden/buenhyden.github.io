'use strict';

// design-system/tokens.ts
var THEME_SKIN_TOKENS = {
  blog: {
    id: "blog",
    cssImportPath: "@buenhyden/design-system/styles/themes/blog.css",
    light: {
      canvas: "#FAF8F5",
      canvasSubtle: "#F4EFE6",
      surface: "#FFFDFA",
      surfaceElevated: "#F3EEE7",
      ink: "#1C1917",
      inkSecondary: "#57534E",
      inkMuted: "#665F5A",
      accent: "#8B6B4A",
      accentSoft: "rgba(139, 107, 74, 0.12)",
      rim: "rgba(28, 25, 23, 0.10)",
      elevation: "0 18px 42px -12px rgba(28, 25, 23, 0.09), 0 4px 12px -2px rgba(28, 25, 23, 0.04)"
    },
    dark: {
      canvas: "#0B0F17",
      canvasSubtle: "#101724",
      surface: "#151D2C",
      surfaceElevated: "#1C273B",
      ink: "#E2E8F0",
      inkSecondary: "#A0AFC2",
      inkMuted: "#8697AE",
      accent: "#93B2D6",
      accentSoft: "rgba(147, 178, 214, 0.15)",
      rim: "rgba(226, 232, 240, 0.13)",
      elevation: "0 24px 56px -12px rgba(3, 7, 18, 0.72), 0 0 0 1px rgba(147, 178, 214, 0.09)"
    }
  },
  business: {
    id: "business",
    cssImportPath: "@buenhyden/design-system/styles/themes/business.css",
    light: {
      canvas: "#F8FAFC",
      canvasSubtle: "#EEF2F6",
      surface: "#FFFFFF",
      surfaceElevated: "#E6ECF4",
      ink: "#0F172A",
      inkSecondary: "#334155",
      inkMuted: "#51627A",
      accent: "#1D4ED8",
      accentSoft: "rgba(29, 78, 216, 0.11)",
      rim: "rgba(15, 23, 42, 0.11)",
      elevation: "0 18px 42px -14px rgba(15, 23, 42, 0.11), 0 4px 12px -2px rgba(15, 23, 42, 0.05)"
    },
    dark: {
      canvas: "#070D19",
      canvasSubtle: "#0C1526",
      surface: "#111C30",
      surfaceElevated: "#17253F",
      ink: "#F1F5F9",
      inkSecondary: "#B4C3D8",
      inkMuted: "#8FA3BE",
      accent: "#60A5FA",
      accentSoft: "rgba(96, 165, 250, 0.16)",
      rim: "rgba(241, 245, 249, 0.14)",
      elevation: "0 24px 56px -12px rgba(2, 6, 23, 0.78), 0 0 0 1px rgba(96, 165, 250, 0.13)"
    }
  },
  service: {
    id: "service",
    cssImportPath: "@buenhyden/design-system/styles/themes/service.css",
    light: {
      canvas: "#F6F7F9",
      canvasSubtle: "#ECEEF3",
      surface: "#FFFFFF",
      surfaceElevated: "#E8EBF2",
      ink: "#111827",
      inkSecondary: "#374151",
      inkMuted: "#586274",
      accent: "#4338CA",
      accentSoft: "rgba(67, 56, 202, 0.11)",
      rim: "rgba(17, 24, 39, 0.10)",
      elevation: "0 14px 34px -12px rgba(17, 24, 39, 0.09), 0 2px 8px -2px rgba(17, 24, 39, 0.04)"
    },
    dark: {
      canvas: "#0C0E14",
      canvasSubtle: "#12151E",
      surface: "#171B26",
      surfaceElevated: "#1F2534",
      ink: "#EEF2F6",
      inkSecondary: "#A9B4C4",
      inkMuted: "#8B98AC",
      accent: "#818CF8",
      accentSoft: "rgba(129, 140, 248, 0.16)",
      rim: "rgba(238, 242, 246, 0.13)",
      elevation: "0 20px 48px -12px rgba(3, 5, 11, 0.78), 0 0 0 1px rgba(129, 140, 248, 0.14)"
    }
  }
};
var CATEGORY_ACCENT_TOKENS = [
  {
    id: "daily",
    toneName: "Sage Olive",
    lightAccent: "#5C7352",
    lightSoft: "rgba(92, 115, 82, 0.13)",
    darkAccent: "#8FAE82",
    darkSoft: "rgba(143, 174, 130, 0.16)"
  },
  {
    id: "travel",
    toneName: "Terracotta Coral",
    lightAccent: "#BF5E44",
    lightSoft: "rgba(191, 94, 68, 0.13)",
    darkAccent: "#E2856B",
    darkSoft: "rgba(226, 133, 107, 0.16)"
  },
  {
    id: "learning",
    toneName: "Amber Ochre",
    lightAccent: "#B27A2E",
    lightSoft: "rgba(178, 122, 46, 0.13)",
    darkAccent: "#DFA95B",
    darkSoft: "rgba(223, 169, 91, 0.16)"
  },
  {
    id: "tech",
    toneName: "Slate Indigo",
    lightAccent: "#4A5D82",
    lightSoft: "rgba(74, 93, 130, 0.13)",
    darkAccent: "#8CA3CE",
    darkSoft: "rgba(140, 163, 206, 0.16)"
  },
  {
    id: "making",
    toneName: "Burnished Copper",
    lightAccent: "#9E5A3C",
    lightSoft: "rgba(158, 90, 60, 0.13)",
    darkAccent: "#D89270",
    darkSoft: "rgba(216, 146, 112, 0.16)"
  },
  {
    id: "culture",
    toneName: "Dusty Plum",
    lightAccent: "#7A4E6D",
    lightSoft: "rgba(122, 78, 109, 0.13)",
    darkAccent: "#C292B4",
    darkSoft: "rgba(194, 146, 180, 0.16)"
  }
];
var SURFACE_ELEVATION_TIERS = [
  {
    tier: 0,
    id: "canvas",
    utilityRecipe: "bg-canvas text-ink"
  },
  {
    tier: 1,
    id: "floating-shell",
    utilityRecipe: "rounded-2xl border border-rim bg-surface/94 shadow-elevation backdrop-blur-xl"
  },
  {
    tier: 2,
    id: "hairline-inset",
    utilityRecipe: "rounded-2xl border border-rim bg-canvas-subtle/50 shadow-none"
  }
];
var FLUID_TYPOGRAPHY_SCALE = [
  {
    id: "display-hero",
    cssSize: "clamp(1.65rem, 3.6vw, 2.55rem)",
    lineHeight: "1.34",
    fontFamily: "serif",
    rules: "MaruBuri + DS-Latin-Serif (102%); word-break: keep-all; text-wrap: balance; dark weight 600;"
  },
  {
    id: "section-h2",
    cssSize: "clamp(1.32rem, 2.2vw, 1.625rem)",
    lineHeight: "1.34",
    fontFamily: "serif",
    rules: "MaruBuri + DS-Latin-Serif; word-break: keep-all; text-wrap: balance;"
  },
  {
    id: "card-h3",
    cssSize: "1.125rem \u2013 1.25rem",
    lineHeight: "1.38",
    fontFamily: "serif",
    rules: "MaruBuri + DS-Latin-Serif; word-break: keep-all;"
  },
  {
    id: "prose-body",
    cssSize: "0.9375rem \u2013 1.03125rem (15px\u201316.5px)",
    lineHeight: "1.74 (EN) \u2013 1.86 (KO)",
    fontFamily: "sans",
    rules: "Pretendard Variable dynamic subset; 65\u201372ch measure; .ds-prose"
  },
  {
    id: "tabular-meta",
    cssSize: "0.75rem (12px WCAG AA floor)",
    lineHeight: "1.45",
    fontFamily: "mono",
    rules: "font-variant-numeric: tabular-nums; >= 12px companion slips; unboxed separators (\xB7)"
  }
];

exports.CATEGORY_ACCENT_TOKENS = CATEGORY_ACCENT_TOKENS;
exports.FLUID_TYPOGRAPHY_SCALE = FLUID_TYPOGRAPHY_SCALE;
exports.SURFACE_ELEVATION_TIERS = SURFACE_ELEVATION_TIERS;
exports.THEME_SKIN_TOKENS = THEME_SKIN_TOKENS;
//# sourceMappingURL=tokens.cjs.map
//# sourceMappingURL=tokens.cjs.map