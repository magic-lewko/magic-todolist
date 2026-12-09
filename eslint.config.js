import js from "@eslint/js";
import tseslint from "typescript-eslint";
import svelte from "eslint-plugin-svelte";
import prettier from "eslint-config-prettier";
import globals from "globals";

export default tseslint.config(
  {
    ignores: [
      "dist",
      "apps-script/dist",
      "test-results",
      "playwright-report",
      ".msa",
      ".claude",
      ".playwright-mcp",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  ...svelte.configs.recommended,
  prettier,
  ...svelte.configs.prettier,
  {
    languageOptions: { globals: globals.browser },
    rules: {
      "no-warning-comments": "error",
      "no-inline-comments": "error",
      "max-lines": ["error", { max: 220, skipBlankLines: true }],
      complexity: ["error", 10],
    },
  },
  {
    files: ["src/lib/*/data/**"],
    rules: { "max-lines": "off" },
  },
  {
    files: ["**/*.svelte", "**/*.svelte.ts"],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    files: ["scripts/**", "e2e/**", "*.config.*"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["scripts/sw-template.js"],
    languageOptions: {
      globals: { ...globals.serviceworker, VERSION: "readonly", FILES: "readonly" },
    },
  },
);
