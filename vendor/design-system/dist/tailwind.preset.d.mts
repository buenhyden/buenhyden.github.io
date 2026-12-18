/**
 * @buenhyden/design-system/tailwind.preset
 * Shared semantic CSS variable preset for Personal Blog, Business Corporate Sites,
 * and SaaS Web Service Workspaces.
 */
declare const buenhydenTailwindPreset: {
    readonly darkMode: readonly ["selector", "[data-theme=\"dark\"]"];
    readonly theme: {
        readonly extend: {
            readonly colors: {
                readonly canvas: "var(--nb-canvas)";
                readonly 'canvas-subtle': "var(--nb-canvas-subtle)";
                readonly surface: "var(--nb-surface)";
                readonly 'surface-elevated': "var(--nb-surface-elevated)";
                readonly ink: "var(--nb-ink)";
                readonly 'ink-secondary': "var(--nb-ink-secondary)";
                readonly 'ink-muted': "var(--nb-ink-muted)";
                readonly accent: "var(--nb-accent)";
                readonly 'accent-soft': "var(--nb-accent-soft)";
                readonly category: "var(--nb-category-accent)";
                readonly 'category-soft': "var(--nb-category-soft)";
                readonly rim: "var(--nb-rim)";
            };
            readonly boxShadow: {
                readonly elevation: "var(--nb-elevation)";
            };
            readonly fontFamily: {
                readonly serif: readonly ["var(--font-noto-serif-kr)", "Georgia", "Cambria", "serif"];
                readonly sans: readonly ["var(--font-plus-jakarta)", "-apple-system", "BlinkMacSystemFont", "\"Apple SD Gothic Neo\"", "\"Pretendard\"", "\"Noto Sans KR\"", "sans-serif"];
                readonly mono: readonly ["var(--font-jetbrains-mono)", "ui-monospace", "SFMono-Regular", "monospace"];
            };
        };
    };
};

export { buenhydenTailwindPreset, buenhydenTailwindPreset as default };
