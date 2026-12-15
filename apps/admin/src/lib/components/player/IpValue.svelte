<script lang="ts">
  import { Copy, Network } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import { copy } from "./copy.ts";
  import { ipHref } from "./ip.ts";

  /** An address in the mono face, with a button that copies it and,
   * optionally, a link to the accounts that used it. Never a place: the
   * portal doesn't derive a location from an address. */
  let { ip, link = true }: { ip: string; link?: boolean } = $props();
  const { t } = locale;
</script>

<span class="pl-ip">
  <span class="ip">{ip}</span>
  <Btn label={t("Copy the address")} kind="sm ghost" icon={Copy} iconOnly onclick={() => copy(ip)} />
  {#if link}
    <a class="pl-ip-link" href={ipHref(ip)}>
      <Network class="icon" aria-hidden="true" />
      {t("Accounts from this address")}
    </a>
  {/if}
</span>
