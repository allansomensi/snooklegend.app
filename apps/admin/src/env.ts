import { defineEnvVars } from "@sveltejs/kit/env";
import { parseApiUrl } from "./lib/api-url.ts";

export const variables = defineEnvVars({
  PUBLIC_API_URL: {
    public: true,
    // Written into the bundle when it is built: the portal has no server.
    static: true,
    description: "The game server's address; its staff API is under /admin/api.",
    schema: parseApiUrl,
  },
});
