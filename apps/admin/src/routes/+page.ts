import { redirect } from "@sveltejs/kit";

// The portal opens on the dashboard.
export function load() {
  redirect(307, "/dashboard");
}
