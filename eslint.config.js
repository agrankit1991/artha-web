import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  // `*.local` as `.gitignore` has it: ESLint does not read `.gitignore`, and
  // a laptop-only folder (`preview.local/vite.config.ts`) is in no tsconfig,
  // so the type-aware parser failed the gate on a file git never sees.
  { ignores: ["dist", "coverage", "**/*.local"] },
  {
    // `prettier` last: it switches off every stylistic rule ESLint and
    // Prettier would otherwise fight over.
    extends: [js.configs.recommended, ...tseslint.configs.strictTypeChecked, prettier],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
);
