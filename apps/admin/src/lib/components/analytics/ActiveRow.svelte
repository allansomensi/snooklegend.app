<script lang="ts">
  import { goto } from "$app/navigation";
  import PlatformBadges from "#lib/components/platform/PlatformBadges.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { winShare, type ActiveSort } from "#lib/ops.ts";
  import type { ActivePlayer } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import { clickable } from "#lib/ui/clickable.ts";
  import Flag from "#lib/ui/Flag.svelte";
  import RoleBadge from "#lib/ui/RoleBadge.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import { playerHref } from "#lib/words.ts";

  /** An account: its place in the order, its flag and name (to its page),
   * what it did in the period and what it plays on. */
  let { p, rank, days, hours, by }: { p: ActivePlayer; rank: number; days: number; hours: boolean; by: ActiveSort } = $props();

  const { t, tf, fmtNum, fmtPct, countryName } = locale;
  const href = $derived(playerHref(p.username));
  const share = $derived(winShare(p));
</script>

{#snippet none()}<span class="faint">—</span>{/snippet}

<tr class="click" {...clickable(() => void goto(href))}>
  <td class="faint num geo-act-rank hide-xs">{fmtNum(rank)}</td>
  <td>
    <span class="person geo-who-name">
      {#if p.country}<span class="geo-who-flag" title={countryName(p.country)}><Flag code={p.country} /></span>{:else}<span class="geo-who-flag" aria-hidden="true"></span>{/if}
      <span class="person-name">
        <a class="name" {href} onclick={(e) => e.stopPropagation()}>{p.username}</a>
        {#if p.online}<Badge kind="success dot">{t("Online")}</Badge>{/if}
        {#if p.role !== "player"}<RoleBadge role={p.role} />{/if}
      </span>
    </span>
  </td>
  <td class={["num", by === "games" && "geo-on"]}>{#if p.games}{fmtNum(p.games)}{:else}<span class="faint">0</span>{/if}</td>
  <td class={["num", by === "rated" && "geo-on"]}>{#if p.rated_games}{fmtNum(p.rated_games)}{:else}<span class="faint">0</span>{/if}</td>
  <td class={["num", by === "win" && "geo-on"]} title={share === null ? undefined : tf("{wins} of {games} games won", { wins: fmtNum(p.wins), games: fmtNum(p.games) })}>
    {#if share === null}{@render none()}{:else}{fmtPct(share, 0)}{/if}
  </td>
  <td class={["num", by === "days" && "geo-on"]}>
    <span class="geo-act-days">{fmtNum(p.days_active)}<span class="faint"> / {fmtNum(days)}</span></span>
  </td>
  {#if hours}<td class={["num", by === "hours" && "geo-on"]}>{#if p.hours_online}{fmtNum(p.hours_online)}{:else}<span class="faint">0</span>{/if}</td>{/if}
  <td class={["nowrap", by === "last_game" && "geo-on"]}>{#if p.last_game_at}<TimeAgo at={p.last_game_at} />{:else}{@render none()}{/if}</td>
  <td class="full">{#if p.platforms.length}<PlatformBadges platforms={p.platforms} />{:else}{@render none()}{/if}</td>
</tr>
