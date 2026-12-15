<script lang="ts">
  // The page for a forgotten password: asking for a link or, opened from the
  // link (with its token after `#`), choosing the new password.
  import type { Dict } from "../../i18n";
  import { watchToken } from "../../lib/account";
  import AskForLink from "./AskForLink.svelte";
  import NewPassword from "./NewPassword.svelte";

  type Props = { t: Dict["account"]; lang: string; support: { text: string; href: string | null } };
  let { t, lang, support }: Props = $props();

  /** The link's token: unknown until the page runs in the browser, then the one in the address (or none). */
  let linked: string | null | undefined = $state(undefined);
  /** "Ask for a new link" leaves this link's token behind (a newer link opened after that is used). */
  let leftBehind: string | null = $state(null);

  $effect(() => watchToken((token) => (linked = token)));

  const token = $derived(linked && linked === leftBehind ? null : linked);
</script>

{#if token === undefined}
  <div class="h-40" aria-hidden="true"></div>
{:else if token}
  {#key token}
    <NewPassword {t} {token} onrestart={() => (leftBehind = token)} />
  {/key}
{:else}
  <AskForLink {t} {lang} {support} />
{/if}
