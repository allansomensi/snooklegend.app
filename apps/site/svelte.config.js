// The islands' Svelte setup (Svelte reads TypeScript itself; Vite handles the rest).
import { vitePreprocess } from "@astrojs/svelte";

export default { preprocess: vitePreprocess() };
