import js from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// Sole lint authority for this repository. The file lives in web/
// because that is where the lint dependencies are installed; `basePath` moves
// every pattern below to the repository root, so `scripts/**` means the
// governance tree and not `scripts/**`.
//
// Invoke it from the repository root:
//   node web/node_modules/eslint/bin/eslint.js --config web/eslint.config.mjs \
//     scripts tests scripts tests web .github .claude .codex

// Declared rather than pulled from the `globals` package, so the set stays
// visible and adds no dependency. Extend it when a lint run reports a global
// this repository actually uses.
const nodeGlobals = {
  AbortController: "readonly",
  Buffer: "readonly",
  TextDecoder: "readonly",
  TextEncoder: "readonly",
  URL: "readonly",
  URLSearchParams: "readonly",
  __dirname: "readonly",
  __filename: "readonly",
  clearInterval: "readonly",
  clearTimeout: "readonly",
  console: "readonly",
  crypto: "readonly",
  fetch: "readonly",
  global: "readonly",
  globalThis: "readonly",
  performance: "readonly",
  process: "readonly",
  queueMicrotask: "readonly",
  setInterval: "readonly",
  setTimeout: "readonly",
  structuredClone: "readonly",
};

export default tseslint.config(
  { basePath: "." },
  {
    ignores: [
      "**/node_modules/**",
      // Vault surface: changed only under the Vault approval boundary.
      "00_System/**",
      // Third-party plugin code this repository does not author.
      ".obsidian/**",
      // Build and run output.
      ".next/**",
      "out/**",
      "out-development/**",
      "out-business/**",
      "out-business-development/**",
      ".profile-runs/**",
      "coverage/**",
      "public/**",
      "playwright-report/**",
      "test-results/**",
      "src/generated/**",
    ],
  },
  js.configs.recommended,
  {
    // A binding destructured only to keep it out of a rest spread is a
    // deliberate omission, not an unused variable.
    rules: {
      "no-unused-vars": [
        "error",
        {
          args: "after-used",
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  {
    // Everything this repository runs on Node.
    files: [
      "scripts/**/*.{js,mjs,cjs}",
      "tests/**/*.{js,mjs,cjs}",
      "scripts/**/*.{js,mjs,cjs}",
      "tests/**/*.{js,mjs,cjs}",
      "scripts/**/*.{js,mjs,cjs}",
      "*.{js,mjs,cjs}",
      ".github/**/*.{js,mjs,cjs}",
      ".claude/**/*.{js,mjs,cjs}",
      ".codex/**/*.{js,mjs,cjs}",
    ],
    languageOptions: {
      sourceType: "module",
      ecmaVersion: "latest",
      globals: nodeGlobals,
    },
  },
  {
    // TypeScript owns undefined-symbol resolution, so the base rule is off and
    // unused bindings are reported by the plugin that understands type syntax.
    files: ["**/*.{ts,tsx,mts,cts}"],
    plugins: { "@typescript-eslint": tseslint.plugin },
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module" },
    },
    rules: {
      "no-undef": "off",
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "after-used",
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  {
    // Next.js rules apply to the Next.js application, not to Node scripts that
    // happen to sit in the same package.
    files: ["src/**/*.{js,jsx,ts,tsx}"],
    plugins: {
      "@next/next": nextPlugin,
      "react-hooks": reactHooks,
    },
    // The lint run is rooted at the repository, so the plugin is told where the
    // Next.js application actually is; without it, no-html-link-for-pages looks
    // for a pages directory at the repository root and reports it as missing.
    settings: { next: { rootDir: "web" } },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
);
