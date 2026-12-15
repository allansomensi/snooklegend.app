<script lang="ts">
  import { Clock, Search, Table, Target } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { LivePlayer } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";

  /** What a player online is doing, as a badge: blue while in a game, amber
   * while waiting for an opponent, quiet otherwise. */
  let { p }: { p: LivePlayer } = $props();
  const { t } = locale;
</script>

{#if p.status === "available" && p.searching}
  <Badge kind="warning" icon={Search}>{t("Looking for a game")}</Badge>
{:else if p.status === "available" && p.vs_computer}
  <Badge icon={Target}>{t("Against the computer")}</Badge>
{:else if p.status === "available" && p.away}
  <Badge icon={Clock}>{t("Away")}</Badge>
{:else if p.status === "playing"}
  <Badge kind="info dot">{t("Playing")}</Badge>
{:else if p.status === "waiting"}
  <Badge kind="warning" icon={Table}>{t("At a table")}</Badge>
{:else if p.status === "available"}
  <Badge>{t("In the lounge")}</Badge>
{:else}
  <Badge>{p.status}</Badge>
{/if}
