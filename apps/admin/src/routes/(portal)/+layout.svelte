<script lang="ts">
  import { useQueryClient } from "@tanstack/svelte-query";
  import type { Snippet } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { api, ApiError, resumeWithDevice, signOutHere } from "#lib/api.ts";
  import Shell from "#lib/components/shell/Shell.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import type { Me } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import ErrorPage from "#lib/ui/ErrorPage.svelte";
  import Spinner from "#lib/ui/Spinner.svelte";

  /** The portal's pages: only for a staff member signed in. Without a session
   * they go to the sign-in page (and come back here after). */
  let { children }: { children: Snippet } = $props();

  const { t } = locale;
  const client = useQueryClient();
  let failure = $state<unknown>(null);
  let attempt = $state(0);
  // A device kept signed in gets a session first (once per visit).
  const resume = !session.token && !!session.device();
  let resuming = $state(resume);
  if (resume) void resumeWithDevice().finally(() => (resuming = false));

  $effect(() => {
    if (resuming) return;
    if (!session.token) {
      // Nothing from the last session stays in memory.
      client.clear();
      const here = page.url.pathname + page.url.search + page.url.hash;
      void goto("/login" + (here !== "/dashboard" ? "?next=" + encodeURIComponent(here) : ""), { replace: true });
      return;
    }
    if (session.me) return;
    void attempt;
    let live = true;
    api<Me>("/me")
      .then((m) => live && session.known(m))
      .catch((e: unknown) => {
        if (live && !(e instanceof ApiError && e.status === 401)) failure = e;
      });
    return () => {
      live = false;
    };
  });
</script>

{#if failure}
  <div class="login">
    <ErrorPage error={failure} onRetry={() => { failure = null; attempt++; }} />
    <Btn label={t("Sign out")} kind="ghost" onclick={() => void signOutHere()} />
  </div>
{:else if session.token && session.me}
  <Shell me={session.me}>{@render children()}</Shell>
{:else}
  <div class="boot"><Spinner lg /></div>
{/if}
