import js from "@eslint/js";
import globals from "globals";

export default [
  {
    ignores: ["dist/**", "dist-wechat/**"],
  },
  js.configs.recommended,
  {
    files: ["src/**/*.js", "web/**/*.js", "scripts/**/*.mjs"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        ...globals.browser,
        wx: "readonly",
      },
    },
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["wechat/**/*.js"],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: "script",
      globals: { wx: "readonly" },
    },
  },
  {
    files: ["cloudfunctions/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: globals.node,
    },
  },
];
