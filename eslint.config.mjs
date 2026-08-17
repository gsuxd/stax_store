import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // 3.10: endurecemos reglas que habrían atrapado los `as any`
    // protectores y las promesas flotantes que aparecen en el codebase.
    // Las reglas tipadas (no-floating-promises, await-thenable) requieren
    // typed linting (parserOptions.project); se activan en una segunda
    // pasada para no romper el lint sin configuración adicional.
    rules: {
      // 3.10: activado como warn para no romper builds. Se eleva a `error`
      // cuando se complete el plan de regeneración de database.types.ts
      // (ver AGENTS.md / sprint 3 pendiente).
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
