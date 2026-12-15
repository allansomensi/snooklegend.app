<script lang="ts">
  import { Flame } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { Tournament } from "#lib/types.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Meter from "#lib/ui/Meter.svelte";
  import { playerHref } from "#lib/words.ts";
  import { pictureOf, standingsOf } from "./live-data.ts";

  /** An arena's table: points so far (a win is 2, 4 on a streak from the
   * third win in a row), best first. */
  let { tm, ratings }: { tm: Tournament; ratings: Map<string, number> } = $props();

  const { t, tf, tn, fmtNum } = locale;
  const rows = $derived(standingsOf(tm));
  const top = $derived(Math.max(1, ...rows.map((s) => s.points)));
  const pictures = $derived(new Map(tm.players.map((p) => [p.username, pictureOf(p)])));
  const games = $derived(rows.some((s) => s.games !== null));
</script>

<div class="live-standings">
  <DataTable cards={false} headers={["#", t("Player"), ...(games ? [{ label: t("Games"), cls: "num" }] : []), { label: t("Points"), cls: "num" }]}>
    {#each rows as s, k (s.username)}
      {@const rating = ratings.get(s.username)}
      <tr class={k === 0 && s.points > 0 ? "live-lead" : ""}>
        <td class="num live-rank">{fmtNum(k + 1)}</td>
        <td>
          <span class="live-standing-name">
            <Avatar name={s.username} size="xs" code={pictures.get(s.username)} />
            <a class="ellipsis" href={playerHref(s.username)}>{s.username}</a>
            {#if rating !== undefined}<span class="num faint live-hide-xs">{fmtNum(rating)}</span>{/if}
            {#if s.streak >= 3}
              <Badge kind="warning" icon={Flame} title={tf("{n} wins in a row: a win is worth 4 points", { n: s.streak })}>{fmtNum(s.streak)}</Badge>
            {/if}
          </span>
        </td>
        {#if games}<td class="num muted">{s.games === null ? "—" : fmtNum(s.games)}</td>{/if}
        <td class="num">
          <span class="live-points" title={tn(s.points, "{n} point", "{n} points")}>
            <Meter value={s.points} max={top} tone="success" label={t("Points")} />
            <b>{fmtNum(s.points)}</b>
          </span>
        </td>
      </tr>
    {/each}
  </DataTable>
</div>
