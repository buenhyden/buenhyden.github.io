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
                readonly 'control-border': "var(--nb-control-border)";
                readonly info: "var(--nb-info)";
                readonly 'info-soft': "var(--nb-info-soft)";
                readonly 'info-rim': "var(--nb-info-rim)";
                readonly success: "var(--nb-success)";
                readonly 'success-soft': "var(--nb-success-soft)";
                readonly 'success-rim': "var(--nb-success-rim)";
                readonly warning: "var(--nb-warning)";
                readonly 'warning-soft': "var(--nb-warning-soft)";
                readonly 'warning-rim': "var(--nb-warning-rim)";
                readonly danger: "var(--nb-danger)";
                readonly 'danger-soft': "var(--nb-danger-soft)";
                readonly 'danger-rim': "var(--nb-danger-rim)";
                readonly error: "var(--nb-error, var(--nb-danger))";
            };
            readonly boxShadow: {
                readonly elevation: "var(--nb-elevation)";
            };
            readonly fontFamily: {
                readonly serif: readonly ["var(--font-serif)", "\"DS-Latin-Serif\"", "\"Newsreader\"", "\"MaruBuri\"", "\"AppleMyungjo\"", "Georgia", "serif"];
                readonly sans: readonly ["var(--font-sans)", "\"Pretendard Variable\"", "\"Pretendard\"", "-apple-system", "BlinkMacSystemFont", "\"Segoe UI\"", "sans-serif"];
                readonly mono: readonly ["var(--font-mono)", "\"JetBrains Mono\"", "\"Fira Code\"", "ui-monospace", "SFMono-Regular", "monospace"];
            };
        };
    };
};

export { buenhydenTailwindPreset, buenhydenTailwindPreset as default };
