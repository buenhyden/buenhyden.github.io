import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    pool: "forks",
    maxWorkers: 2,
    testTimeout: 20000,
    // The contract suite parses the whole bilingual corpus in one beforeAll.
    hookTimeout: 60000,
    // Default to Node so pure logic, integration, and contract tests avoid happy-dom startup cost.
    // React component tests opt into `// @vitest-environment happy-dom`.
    environment: "node",
    include: [
      "tests/unit/**/*.test.ts",
      "tests/unit/**/*.test.tsx",
      "tests/integration/**/*.test.ts",
      "tests/contracts/**/*.test.ts",
    ],
    exclude: ["tests/e2e/**"],
    globals: true,
    coverage: {
      provider: "v8",
      clean: false,
      reporter: ["text", "json", "html"],
      include: [
        "src/lib/**/*.{ts,tsx}",
        "src/i18n/**/*.{ts,tsx}",
        "src/components/**/*.{ts,tsx}",
      ],
      exclude: ["src/**/*.d.ts", "src/generated/**"],
    },
  },
});
