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
      // A Skill keeps its helper and the helper's test in its own folder.
      ".agents/skills/*/scripts/*.test.mjs",
    ],
    exclude: [
      "tests/e2e/**",
      "node_modules/**",
      ".worktrees/**",
      ".workspace/**",
      ".workspace-tmp/**",
      ".workspace-memory/**",
      ".workspace-sessions/**",
    ],
    globals: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "json-summary"],
      reportsDirectory: "coverage",
      include: ["src/**/*.{ts,tsx}", "scripts/**/*.mjs"],
      exclude: ["src/generated/**", "**/*.d.ts", "**/*.test.*"],
    },
  },
});
