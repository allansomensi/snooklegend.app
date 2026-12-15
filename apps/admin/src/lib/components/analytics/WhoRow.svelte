<script lang="ts">
  import { goto } from "$app/navigation";
  import ClientBadges from "#lib/components/platform/ClientBadges.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { PlatformPlayer } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import { clickable } from "#lib/ui/clickable.ts";
  import Flag from "#lib/ui/Flag.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import { playerHref } from "#lib/words.ts";

  /** An account: its flag and name (to its page), a badge for each game it
   * has signed in with, when it was first and last seen with any of them. */
  let { p }: { p: PlatformPlayer } = $props();

  const { t, fmtNum, countryName } = locale;
  const href = $derived(playerHref(p.username));
</script>

<tr class="click" {...clickable(() => void goto(href))}>
  <td>
    <span class="person geo-who-name">
      {#if p.country}<span class="geo-who-flag" title={countryName(p.country)}><Flag code={p.country} /></span>{:else}<span class="geo-who-flag" aria-hidden="true"></span>{/if}
      <a class="name" {href} onclick={(e) => e.stopPropagation()}>{p.username}</a>
    </span>
  </td>
  <td class="full"><ClientBadges clients={p.clients} /></td>
  <td class="nowrap"><TimeAgo at={p.first_seen} /></td>
  <td class="nowrap">{#if p.online}<Badge kind="success dot">{t("Online now")}</Badge>{:else}<TimeAgo at={p.last_seen} />{/if}</td>
  <td class="num">{fmtNum(p.sign_ins)}</td>
</tr>
