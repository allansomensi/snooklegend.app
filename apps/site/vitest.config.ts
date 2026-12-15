/// <reference types="vitest/config" />
// The tests (`pnpm test`): src/**/*.test.ts, with Astro's Vite setup so the
// modules that read `astro:env` load as they do in the build.
import { getViteConfig } from "astro/config";

export default getViteConfig({
  test: { include: ["src/**/*.test.ts"] },
});
