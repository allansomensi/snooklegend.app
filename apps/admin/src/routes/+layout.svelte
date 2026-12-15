<script lang="ts">
  import "@fontsource-variable/geist";
  import "@fontsource-variable/geist-mono";
  import "#lib/styles/app.css";
  import { QueryClientProvider } from "@tanstack/svelte-query";
  import type { Snippet } from "svelte";
  import { pauseWhenIdle } from "#lib/idle.ts";
  import { createQueryClient } from "#lib/query.svelte.ts";
  import DialogHost from "#lib/ui/DialogHost.svelte";
  import Toaster from "#lib/ui/Toaster.svelte";

  let { children }: { children: Snippet } = $props();

  const client = createQueryClient();
  // Nobody at the portal for a while: no refreshing until someone is back.
  pauseWhenIdle(client);
</script>

<QueryClientProvider {client}>
  {@render children()}
  <DialogHost />
  <Toaster />
</QueryClientProvider>
