<script lang="ts">
  import { CalendarDays, Clock, Crown, Medal, Target, Trophy } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { UserDetail } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";

  /** What the player did against the computer: the tour, the medals of its
   * tournaments, the drills and the daily challenges (as the server knows
   * them: progress on the tour before its final stays in the player's game). */
  let { d }: { d: UserDetail } = $props();

  type Medals = [number, number, number];
  const sum = (a: Medals) => a[0] + a[1] + a[2];

  const { t, tf, tn, fmtNum, fmtDate } = locale;
  const c = $derived(d.computer || {});
  const medals = $derived(c.medals || { knockout: [0, 0, 0] as Medals, arena: [0, 0, 0] as Medals });
  const allMedals = $derived(sum(medals.knockout) + sum(medals.arena));
  const golds = $derived(medals.knockout[0] + medals.arena[0]);
  const formatName = (f: string) => (f === "arena" ? t("Arena") : t("Knockout"));
  const placeName = (p: number) => [t("Gold"), t("Silver"), t("Bronze")][p - 1] || String(p);
  const placeTone = (p: number) => ["warning", "", "danger"][p - 1] || "";
  const finals = $derived(c.finals || 0);
  const tourSub = $derived(
    c.tour_won_at ? tf("on {when}", { when: fmtDate(c.tour_won_at) }) : finals ? tn(finals, "{n} final played", "{n} finals played") : t("No final played yet"),
  );
  const recent = $derived(c.recent_medals || []);
  const drills = $derived((c.drills || []).slice().sort((a, b) => b.stars - a.stars || b.best - a.best));
  const stars = $derived({ n: c.drill_stars || 0, max: c.drill_stars_max || 0 });
</script>

{#snippet medalRow(label: string, m: Medals)}
  <tr>
    <td>{label}</td>
    <td class="num">{fmtNum(m[0])}</td>
    <td class="num">{fmtNum(m[1])}</td>
    <td class="num">{fmtNum(m[2])}</td>
    <td class="num"><b>{fmtNum(sum(m))}</b></td>
  </tr>
{/snippet}

<div class="stack">
  <div class="kpis cols-4">
    <Kpi label={t("The tour")} value={c.tour_won_at ? t("Won") : t("Not won yet")} sub={tourSub} icon={Crown} tone={c.tour_won_at ? "success" : ""} />
    <Kpi label={t("Tournament medals")} value={fmtNum(allMedals)} sub={tn(golds, "{n} gold", "{n} gold")} icon={Trophy} tone="warning" />
    <Kpi label={t("Drill stars")} value={tf("{n} of {max}", stars)} sub={tn(drills.length, "{n} drill done", "{n} drills done")} icon={Target} tone="info" />
    <Kpi label={t("Daily challenges topped")} value={fmtNum(c.daily_wins || 0)} icon={CalendarDays} />
  </div>
  <Card>
    <CardHead title={t("The tour")} sub={t("Its final is checked by the server; the stages before it stay in the player's game.")} icon={Crown} />
    <div class="card-body stack">
      <div>
        {c.tour_won_at ? tf("Won the final on {when}: the tour's cue and achievement.", { when: fmtDate(c.tour_won_at) }) : t("Has not won the tour's final yet.")}
      </div>
      <div class="faint">
        {finals
          ? tf("{n} finals dealt by the server (of the latest {kept} kept), the last on {when}.", { n: fmtNum(finals), kept: c.finals_kept || finals, when: fmtDate(c.last_final) })
          : t("No final dealt yet.")}
      </div>
    </div>
  </Card>
  <Card>
    <CardHead
      title={t("Medals of the tournaments against the computer")}
      sub={t("Kept in the account once the player is online; shown only here and on the game's Tournament tab.")}
      icon={Medal}
    />
    <DataTable
      cards={false}
      headers={[t("Format"), { label: t("Gold"), cls: "num" }, { label: t("Silver"), cls: "num" }, { label: t("Bronze"), cls: "num" }, { label: t("Total"), cls: "num" }]}
    >
      {@render medalRow(t("Knockout"), medals.knockout)}
      {@render medalRow(t("Arena"), medals.arena)}
    </DataTable>
  </Card>
  {#if recent.length}
    <Card>
      <CardHead title={t("Latest medals")} sub={tn(recent.length, "{n} shown", "{n} shown")} icon={Clock} />
      <DataTable headers={[t("When"), t("Medal"), t("Format"), t("Tournament")]}>
        {#each recent as m, k (k)}
          <tr>
            <td class="nowrap">{fmtDate(m.at)}</td>
            <td><Badge kind={placeTone(m.place)}>{placeName(m.place)}</Badge></td>
            <td>{formatName(m.format)}</td>
            <td class="mono faint">#{m.cup}</td>
          </tr>
        {/each}
      </DataTable>
    </Card>
  {/if}
  <Card>
    <CardHead title={t("Drills")} sub={tf("{n} of {max} stars", stars)} icon={Target} />
    {#if drills.length}
      <DataTable cards={false} headers={[t("Drill"), { label: t("Best"), cls: "num" }, t("Stars")]}>
        {#each drills as x (x.code)}
          <tr>
            <td>{x.name ? t(x.name) : x.code}</td>
            <td class="num">{fmtNum(x.best)}</td>
            <td>
              <span class="stars" role="img" aria-label={tf("{n} of {max}", { n: x.stars, max: 3 })}>
                {"★".repeat(x.stars)}<span class="faint">{"☆".repeat(Math.max(0, 3 - x.stars))}</span>
              </span>
            </td>
          </tr>
        {/each}
      </DataTable>
    {:else}
      <Empty compact icon={Target} title={t("No drill done yet")} />
    {/if}
  </Card>
</div>
