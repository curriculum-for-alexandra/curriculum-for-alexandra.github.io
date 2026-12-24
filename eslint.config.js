import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
export default [
  {
    ignores: [
      "dist/**",
      "release/**",
      "test-results/**",
      "screenshots/**",
      "playwright-report/**",
      "coverage/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["scripts/**/*.mjs", "*.js"],
    languageOptions: { globals: globals.node },
  },
];
