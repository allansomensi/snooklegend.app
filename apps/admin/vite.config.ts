import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig, loadEnv } from "vite";
import { parseApiUrl } from "./src/lib/api-url.ts";

/** The hashes of the scripts written into src/app.html (the theme's): SvelteKit
 * hashes only the scripts it adds itself. */
function templateScriptHashes(): `sha256-${string}`[] {
  const html = readFileSync(new URL("./src/app.html", import.meta.url), "utf8");
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `sha256-${createHash("sha256").update(code ?? "").digest("base64")}` as const,
  );
}

export default defineConfig(({ mode }) => {
  const api = parseApiUrl(loadEnv(mode, process.cwd(), "PUBLIC_").PUBLIC_API_URL);
  return {
    plugins: [
      sveltekit({
        // A single-page app: every address is drawn in the browser from
        // index.html (the Worker answers any path it has no file for with it).
        adapter: adapter({ fallback: "index.html" }),
        csp: {
          mode: "hash",
          directives: {
            "default-src": ["self"],
            "script-src": ["self", ...templateScriptHashes()],
            "style-src": ["self"],
            // The menus and tips are placed with a style attribute (bits-ui).
            "style-src-attr": ["unsafe-inline"],
            "img-src": ["self", "data:", "blob:"],
            "font-src": ["self"],
            "connect-src": ["self", api],
            "manifest-src": ["self"],
            "worker-src": ["self"],
            "object-src": ["none"],
            "base-uri": ["none"],
            "form-action": ["none"],
            "upgrade-insecure-requests": api.startsWith("https:"),
          },
        },
      }),
    ],
  };
});
