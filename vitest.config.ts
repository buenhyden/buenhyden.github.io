import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    pool: "forks",
    maxWorkers: 2,
    environment: "happy-dom",
    env: { BLOG_ENV: "development" },
    setupFiles: ["tests/support/setup.tsx"],
    // `*.integration.test.tsx` runs in the same Node pass as the unit suite;
    // it is separate only in name, to mark assertions that span surfaces.
    include: [
      "tests/unit/**/*.unit.test.ts",
      "tests/unit/**/*.unit.test.tsx",
      "tests/integration/**/*.integration.test.ts",
      "tests/integration/**/*.integration.test.tsx",
    ],
    exclude: ["tests/e2e/**"],
    globals: true,
    coverage: {
      provider: "v8",
      clean: false,
      reporter: ["text", "json", "html"],
      include: [
        "src/contexts/**/*.{ts,tsx}",
        "src/lib/config/site-config-loader.ts",
        // The recognition-media resolver chain. Without these the whole
        // thumbnail feature was invisible to this gate, so a regression in it
        // could not move the number.
        "src/lib/content/resolve-thumbnail.ts",
        "src/lib/content/thumbnail-presentation.ts",
        "src/lib/content/thumbnail-registry.ts",
        "src/lib/content/routing.ts",
        "src/lib/content/slugify.ts",
        "src/lib/content/taxonomy-selection.ts",
        "src/lib/content/travel-map.ts",
        "src/lib/date.ts",
        "src/lib/design/**/*.{ts,tsx}",
        "src/lib/media/**/*.{ts,tsx}",
        "src/lib/utils.ts",
        "src/components/layout/Footer.tsx",
        "src/components/layout/MobileMenu.tsx",
        "src/components/layout/TocStore.tsx",
        "src/components/surfaces/**/*.{ts,tsx}",
        "src/components/system/compositions/ArticleMetaRow.tsx",
        "src/components/system/compositions/TaxonomyRail.tsx",
        "src/components/system/primitives/ContentThumbnail.tsx",
        "src/components/system/primitives/SectionEyebrow.tsx",
      ],
      exclude: ["src/**/*.d.ts", "src/**/index.ts"],
      thresholds: {
        lines: 90,
        functions: 90,
        statements: 90,
        branches: 90,
      },
    },
  },
});
