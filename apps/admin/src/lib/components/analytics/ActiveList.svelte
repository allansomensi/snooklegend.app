<script lang="ts" module>
  import { msg } from "#lib/i18n/index.ts";
  import { ACTIVE_SORTS, sortActive, type ActiveSort } from "#lib/ops.ts";

  /** How many players are shown before "Show all". */
  const FIRST = 50;
  /** The orders, as a phone names them (a table's headings are hidden there). */
  const ORDERS: Record<ActiveSort, string> = {
    games: msg("Most games"), rated: msg("Most rated games"), win: msg("Best win rate"), days: msg("Most days active"),
    hours: msg("Most hours online"), last_game: msg("Played most recently"), name: msg("Name"),
  };
</script>

<script lang="ts">
  import { ArrowDown, ArrowUp, ChevronDown, ChevronsUpDown, ChevronUp, CircleHelp, Flame } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import type { ActivePlayers } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import DataTable, { type Header } from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import ActiveRow from "./ActiveRow.svelte";

  /** The most active players of a period, in the order of the address
   * (?by=&rev=1); `stale`: another period's while its own loads. */
  let { d, stale }: { d: ActivePlayers; stale: boolean } = $props();

  const { t, tf, tn, fmtNum } = locale;
  let all = $state(false);
  // The hours are there only over a period the server keeps them for.
  const hours = $derived(d.players.some((p) => p.hours_online !== undefined));
  const by = $derived(ACTIVE_SORTS.find((k) => k === param("by") && (k !== "hours" || hours)) ?? "games");
  const reversed = $derived(param("rev") === "1");
  const order = (key: ActiveSort, rev: boolean) => setParams({ by: key === "games" ? null : key, rev: rev ? 1 : null });
  const sorted = $derived(sortActive(d.players, by, reversed));
  const shown = $derived(all ? sorted : sorted.slice(0, FIRST));
  const names = $derived<Record<ActiveSort, string>>({
    name: t("Player"), games: t("Games"), rated: t("Rated"), win: t("Win rate"), days: t("Days active"), hours: t("Hours online"), last_game: t("Last game"),
  });

  // A heading that orders the list: once for its own order (the most
  // first, names from A), again for the other way round. The arrow shows
  // which way the values run down the column.
  const down = (key: ActiveSort) => (key === "name") === reversed;
  const head = (key: ActiveSort, label: Snippet, num = true): Header => ({
    text: names[key],
    cls: (num ? "num " : "") + "geo-act-th" + (by === key ? " geo-on" : ""),
    sort: by !== key ? "none" : down(key) ? "descending" : "ascending",
    label,
  });
  const headers = $derived<Header[]>([
    { label: "#", cls: "geo-act-rank" },
    head("name", byName, false),
    head("games", byGames),
    head("rated", byRated),
    head("win", byWin),
    head("days", byDays),
    ...(hours ? [head("hours", byHours)] : []),
    head("last_game", byLastGame, false),
    t("Plays on"),
  ]);
</script>

{#snippet sortButton(key: ActiveSort)}
  {@const on = by === key}
  {@const Icon = !on ? ChevronsUpDown : down(key) ? ArrowDown : ArrowUp}
  <button type="button" class="geo-act-sort" title={tf("Order by: {what}", { what: t(ORDERS[key]) })} onclick={() => order(key, on ? !reversed : false)}>
    {names[key]}
    <Icon class="icon" aria-hidden="true" />
  </button>
{/snippet}
<!-- A table's heading takes a snippet without arguments: one per column. -->
{#snippet byName()}{@render sortButton("name")}{/snippet}
{#snippet byGames()}{@render sortButton("games")}{/snippet}
{#snippet byRated()}{@render sortButton("rated")}{/snippet}
{#snippet byWin()}{@render sortButton("win")}{/snippet}
{#snippet byDays()}{@render sortButton("days")}{/snippet}
{#snippet byHours()}{@render sortButton("hours")}{/snippet}
{#snippet byLastGame()}{@render sortButton("last_game")}{/snippet}

<Card class={["pl-list geo-act", stale && "is-stale"]}>
  <div class="pl-results" aria-live="polite">
    <span class="geo-act-count">
      <b class="pl-count">{tn(d.total, "{n} active account", "{n} active accounts")}</b>
      {#if d.total > d.players.length}
        <span class="faint">{tf("the {n} with the most games are listed", { n: fmtNum(d.players.length) })}</span>
      {/if}
    </span>
    {#if d.players.length}
      <select class="select geo-act-order" aria-label={t("Order")} value={by} onchange={(e) => order(e.currentTarget.value as ActiveSort, false)}>
        {#each ACTIVE_SORTS.filter((k) => k !== "hours" || hours) as k (k)}<option value={k}>{t(ORDERS[k])}</option>{/each}
      </select>
    {/if}
  </div>
  {#if d.players.length}
    <DataTable class="geo-act-table" lead={2} {headers}>
      {#each shown as p, k (p.username)}<ActiveRow {p} rank={k + 1} days={d.days} {hours} {by} />{/each}
    </DataTable>
  {:else}
    <Empty icon={Flame} title={t("Nobody was active in these days")}
      text={t("An account shows up here once it finishes a game against another player or signs in to the game.")} />
  {/if}
  {#if sorted.length > FIRST}
    <div class="card-foot geo-foot">
      <Btn kind="sm ghost" icon={all ? ChevronUp : ChevronDown} onclick={() => (all = !all)}
        label={all ? t("Show fewer") : tf("Show all {n}", { n: fmtNum(sorted.length) })} />
    </div>
  {/if}
  <div class="card-foot geo-note">
    <CircleHelp class="icon" aria-hidden="true" />
    <span>
      {t("Games are those of one player against another that ended in the period: casual, rated, in tournaments and by correspondence. Doubles and games against the computer or the clock are not counted. Days active are the days the account signed in to the game; the period is whole days in UTC, today included.")}
      {hours || d.days <= d.hours_days
        ? t("Hours online are the hours of the clock in which the account was online, not the time played: five minutes in an hour count as that hour.")
        : tf("Hours online are kept for {n} days: they show over a period no longer than that.", { n: fmtNum(d.hours_days) })}
    </span>
  </div>
</Card>
