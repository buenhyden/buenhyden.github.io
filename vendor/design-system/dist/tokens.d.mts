type ThemeMode = 'light' | 'dark';
type ThemeSkinId = 'blog' | 'business' | 'service';
type SemanticStatusTone = 'info' | 'success' | 'warning' | 'danger';
type WorkspaceDensity = 'comfortable' | 'compact';
type CategoryAccentId = 'daily' | 'travel' | 'learning' | 'tech' | 'making' | 'culture';
/** Backwards-compatible alias for scoped `[data-category]` accent keys */
type CategoryId = CategoryAccentId;
interface ThemeTokenPalette {
    canvas: string;
    canvasSubtle: string;
    surface: string;
    surfaceElevated: string;
    ink: string;
    inkSecondary: string;
    inkMuted: string;
    accent: string;
    accentSoft: string;
    rim: string;
    controlBorder: string;
    elevation: string;
    info: string;
    infoSoft: string;
    infoRim: string;
    success: string;
    successSoft: string;
    successRim: string;
    warning: string;
    warningSoft: string;
    warningRim: string;
    danger: string;
    dangerSoft: string;
    dangerRim: string;
}
interface ThemeSkinDefinition {
    id: ThemeSkinId;
    cssImportPath: string;
    light: ThemeTokenPalette;
    dark: ThemeTokenPalette;
}
declare const THEME_SKIN_TOKENS: Record<ThemeSkinId, ThemeSkinDefinition>;
interface WorkspaceDensityToken {
    id: WorkspaceDensity;
    cardPadding: string;
    densityPadding: string;
    densityGap: string;
    desktopControlHeight: string;
    mobileTouchFloor: string;
}
declare const WORKSPACE_DENSITY_TOKENS: Record<WorkspaceDensity, WorkspaceDensityToken>;
interface CategoryAccentToken {
    id: CategoryAccentId;
    toneName: string;
    lightAccent: string;
    lightSoft: string;
    darkAccent: string;
    darkSoft: string;
}
declare const CATEGORY_ACCENT_TOKENS: readonly CategoryAccentToken[];
interface SurfaceTierSpec {
    tier: 0 | 1 | 2;
    id: 'canvas' | 'floating-shell' | 'hairline-inset';
    utilityRecipe: string;
}
declare const SURFACE_ELEVATION_TIERS: readonly SurfaceTierSpec[];
interface FluidTypographyToken {
    id: string;
    cssSize: string;
    lineHeight: string;
    fontFamily: 'serif' | 'sans' | 'mono';
    rules: string;
}
declare const FLUID_TYPOGRAPHY_SCALE: readonly FluidTypographyToken[];

export { CATEGORY_ACCENT_TOKENS, type CategoryAccentId, type CategoryAccentToken, type CategoryId, FLUID_TYPOGRAPHY_SCALE, type FluidTypographyToken, SURFACE_ELEVATION_TIERS, type SemanticStatusTone, type SurfaceTierSpec, THEME_SKIN_TOKENS, type ThemeMode, type ThemeSkinDefinition, type ThemeSkinId, type ThemeTokenPalette, WORKSPACE_DENSITY_TOKENS, type WorkspaceDensity, type WorkspaceDensityToken };
