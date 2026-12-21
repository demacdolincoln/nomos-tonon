import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "coverage", "docs"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{
        regex: "^(react|react-dom|dexie|@coderline/alphatab|tone)(/|$)|(^|/)(ui|services|state)(/|$)",
        message: "src/core é TypeScript puro (ADR-001).",
      }] }],
      "no-restricted-globals": ["error", "window", "document", "navigator", "fetch",
        "XMLHttpRequest", "indexedDB", "localStorage", "sessionStorage", "AudioContext"],
    },
  },
);
