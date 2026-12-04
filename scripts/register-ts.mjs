// Lets the publication-gate scripts run on plain Node (built-in TypeScript type stripping)
// while importing the app's content layer, which uses extensionless imports and the "@/" alias
// (bundler-style resolution, tsconfig "paths"). No extra dependency. Usage:
//   node --import ./scripts/register-ts.mjs scripts/validate-content.ts
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

const SRC = new URL("../src/", import.meta.url);
const HAS_EXTENSION = /\.(?:[cm]?[jt]sx?|json)$/;

registerHooks({
  resolve(specifier, context, nextResolve) {
    let spec = specifier.startsWith("@/") ? new URL(specifier.slice(2), SRC).href : specifier;
    const relative = spec.startsWith("./") || spec.startsWith("../") || spec.startsWith("file:");
    if (relative && !HAS_EXTENSION.test(spec) && context.parentURL) {
      const base = new URL(spec, context.parentURL).href;
      for (const suffix of [".ts", ".tsx", "/index.ts"]) {
        if (existsSync(new URL(base + suffix))) {
          spec = base + suffix;
          break;
        }
      }
    }
    return nextResolve(spec, context);
  },
});
