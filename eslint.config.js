// One ESLint configuration for the whole repository: TypeScript (strict,
// type-aware rules left to `astro check` and `svelte-check`), the landing's
// Astro and Svelte files and the portal's Svelte files.
import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import svelte from "eslint-plugin-svelte";
import globals from "globals";
import ts from "typescript-eslint";

export default ts.config(
  {
    ignores: ["**/dist/", "**/build/", "**/.astro/", "**/.svelte-kit/", "**/.wrangler/", "**/node_modules/", "scripts/**/*.py"],
  },
  js.configs.recommended,
  ...ts.configs.strict,
  ...astro.configs.recommended,
  ...svelte.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    // TypeScript itself checks for undefined names (and knows the DOM's types,
    // which no-undef doesn't): typescript-eslint's advice.
    files: ["**/*.ts", "**/*.svelte", "**/*.astro"],
    rules: { "no-undef": "off" },
  },
  {
    files: ["**/*.svelte", "**/*.svelte.ts"],
    languageOptions: { parserOptions: { parser: ts.parser, extraFileExtensions: [".svelte"] } },
    rules: {
      // Links inside the portal go through its own `href()`; the landing is plain HTML.
      "svelte/no-navigation-without-resolve": "off",
    },
  },
);
