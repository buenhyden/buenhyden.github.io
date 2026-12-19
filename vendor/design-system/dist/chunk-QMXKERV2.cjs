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
      controlBorder: "#78716C",
      elevation: "0 18px 42px -12px rgba(28, 25, 23, 0.09), 0 4px 12px -2px rgba(28, 25, 23, 0.04)",
      info: "#1D5B8A",
      infoSoft: "rgba(29, 91, 138, 0.11)",
      infoRim: "rgba(29, 91, 138, 0.28)",
      success: "#236B46",
      successSoft: "rgba(35, 107, 70, 0.11)",
      successRim: "rgba(35, 107, 70, 0.28)",
      warning: "#8F510B",
      warningSoft: "rgba(143, 81, 11, 0.11)",
      warningRim: "rgba(143, 81, 11, 0.28)",
      danger: "#B42828",
      dangerSoft: "rgba(180, 40, 40, 0.11)",
      dangerRim: "rgba(180, 40, 40, 0.28)"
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
      controlBorder: "#76879F",
      elevation: "0 24px 56px -12px rgba(3, 7, 18, 0.72), 0 0 0 1px rgba(147, 178, 214, 0.09)",
      info: "#7CC0F2",
      infoSoft: "rgba(124, 192, 242, 0.16)",
      infoRim: "rgba(124, 192, 242, 0.34)",
      success: "#6AD29D",
      successSoft: "rgba(106, 210, 157, 0.16)",
      successRim: "rgba(106, 210, 157, 0.34)",
      warning: "#EBB354",
      warningSoft: "rgba(235, 179, 84, 0.16)",
      warningRim: "rgba(235, 179, 84, 0.34)",
      danger: "#F28482",
      dangerSoft: "rgba(242, 132, 130, 0.16)",
      dangerRim: "rgba(242, 132, 130, 0.34)"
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
      controlBorder: "#64748B",
      elevation: "0 18px 42px -14px rgba(15, 23, 42, 0.11), 0 4px 12px -2px rgba(15, 23, 42, 0.05)",
      info: "#035E8C",
      infoSoft: "rgba(3, 94, 140, 0.10)",
      infoRim: "rgba(3, 94, 140, 0.28)",
      success: "#166B44",
      successSoft: "rgba(22, 107, 68, 0.10)",
      successRim: "rgba(22, 107, 68, 0.28)",
      warning: "#925008",
      warningSoft: "rgba(146, 80, 8, 0.10)",
      warningRim: "rgba(146, 80, 8, 0.28)",
      danger: "#B91C1C",
      dangerSoft: "rgba(185, 28, 28, 0.10)",
      dangerRim: "rgba(185, 28, 28, 0.28)"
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
      controlBorder: "#7C92B0",
      elevation: "0 24px 56px -12px rgba(2, 6, 23, 0.78), 0 0 0 1px rgba(96, 165, 250, 0.13)",
      info: "#67C6F7",
      infoSoft: "rgba(103, 198, 247, 0.16)",
      infoRim: "rgba(103, 198, 247, 0.34)",
      success: "#5ED49A",
      successSoft: "rgba(94, 212, 154, 0.16)",
      successRim: "rgba(94, 212, 154, 0.34)",
      warning: "#F2B94B",
      warningSoft: "rgba(242, 185, 75, 0.16)",
      warningRim: "rgba(242, 185, 75, 0.34)",
      danger: "#F87D7D",
      dangerSoft: "rgba(248, 125, 125, 0.16)",
      dangerRim: "rgba(248, 125, 125, 0.34)"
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
      controlBorder: "#6B7280",
      elevation: "0 14px 34px -12px rgba(17, 24, 39, 0.09), 0 2px 8px -2px rgba(17, 24, 39, 0.04)",
      info: "#075E94",
      infoSoft: "rgba(7, 94, 148, 0.10)",
      infoRim: "rgba(7, 94, 148, 0.28)",
      success: "#156B49",
      successSoft: "rgba(21, 107, 73, 0.10)",
      successRim: "rgba(21, 107, 73, 0.28)",
      warning: "#91500A",
      warningSoft: "rgba(145, 80, 10, 0.10)",
      warningRim: "rgba(145, 80, 10, 0.28)",
      danger: "#BE1E2D",
      dangerSoft: "rgba(190, 30, 45, 0.10)",
      dangerRim: "rgba(190, 30, 45, 0.28)"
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
      controlBorder: "#7D8AA1",
      elevation: "0 20px 48px -12px rgba(3, 5, 11, 0.78), 0 0 0 1px rgba(129, 140, 248, 0.14)",
      info: "#6CC2F8",
      infoSoft: "rgba(108, 194, 248, 0.16)",
      infoRim: "rgba(108, 194, 248, 0.34)",
      success: "#62D6A0",
      successSoft: "rgba(98, 214, 160, 0.16)",
      successRim: "rgba(98, 214, 160, 0.34)",
      warning: "#F0B64C",
      warningSoft: "rgba(240, 182, 76, 0.16)",
      warningRim: "rgba(240, 182, 76, 0.34)",
      danger: "#F67F85",
      dangerSoft: "rgba(246, 127, 133, 0.16)",
      dangerRim: "rgba(246, 127, 133, 0.34)"
    }
  }
};
var WORKSPACE_DENSITY_TOKENS = {
  comfortable: {
    id: "comfortable",
    cardPadding: "1.5rem",
    densityPadding: "1.25rem",
    densityGap: "1rem",
    desktopControlHeight: "2.5rem",
    mobileTouchFloor: "44px"
  },
  compact: {
    id: "compact",
    cardPadding: "1rem",
    densityPadding: "0.75rem",
    densityGap: "0.625rem",
    desktopControlHeight: "2.125rem",
    mobileTouchFloor: "44px"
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
exports.WORKSPACE_DENSITY_TOKENS = WORKSPACE_DENSITY_TOKENS;
//# sourceMappingURL=chunk-QMXKERV2.cjs.map
