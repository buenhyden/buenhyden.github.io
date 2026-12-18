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
    environment: "happy-dom",
    include: [
      "tests/contracts/**/*.test.ts",
      "tests/unit/**/*.test.ts",
      "tests/unit/**/*.test.tsx",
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
