import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const NEXT_APP = ["apps/web-b2b/**/*.{js,jsx,ts,tsx}"];

export default defineConfig([
  globalIgnores([
    "**/.next/**",
    "**/dist/**",
    "**/next-env.d.ts",
    "backend/**",
    "references/**",
    "reports/**",
    ".lighthouseci/**",
  ]), // fmt: skip
  // Web B2B (Next.js): bộ luật chính thức của Next, chỉ áp cho app này.
  ...[...nextVitals, ...nextTs].map((c) => ({ ...c, files: NEXT_APP })),
  { files: NEXT_APP, settings: { next: { rootDir: "apps/web-b2b/" } } },
  // Web Admin, Web Creator (Vite) và package dùng chung.
  {
    files: [
      "apps/web-admin/**/*.{ts,tsx}",
      "apps/web-creator/**/*.{ts,tsx}",
      "packages/**/*.{ts,tsx}",
    ],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: { globals: globals.browser },
  },
]);
