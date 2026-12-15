<script lang="ts" module>
  import { msg } from "#lib/i18n/index.ts";

  /** The orders of the list: [value, words]. */
  export const SORTS: [string, string][] = [
    ["last_seen", msg("Seen most recently")], ["platforms", msg("Most platforms")], ["sign_ins", msg("Most sign-ins")], ["name", msg("Name")],
  ];
</script>

<script lang="ts">
  import { ChevronLeft, ChevronRight, CircleHelp, FilterX, MonitorSmartphone, UserSearch } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { PlatformPlayersPage } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import WhoRow from "./WhoRow.svelte";

  /** A page of who plays where: its count, its order, the accounts and the
   * pager. */
  let { d, q, filtered, pageNo, stale, onPage, onClear, sort, onSort }: {
    d: PlatformPlayersPage;
    q: string;
    filtered: boolean;
    pageNo: number;
    stale: boolean;
    onPage: (p: number) => void;
    onClear: () => void;
    sort: string;
    onSort: (v: string) => void;
  } = $props();

  const { t, tf, tn, fmtNum } = locale;
  const pages = $derived(Math.max(1, Math.ceil(d.total / d.per_page)));
  const from = $derived(d.total ? pageNo * d.per_page + 1 : 0);
  const to = $derived(Math.min(d.total, (pageNo + 1) * d.per_page));
  const count = $derived(
    q ? tn(d.total, "{n} account matches “{q}”", "{n} accounts match “{q}”").replace("{q}", () => q) : tn(d.total, "{n} account", "{n} accounts"),
  );
  const range = $derived(tf("{from}–{to} of {total}", { from: fmtNum(from), to: fmtNum(to), total: fmtNum(d.total) }));
</script>

<Card class={["pl-list", stale && "is-stale"]}>
  <div class="pl-results" aria-live="polite">
    <b class="pl-count">{count}</b>
    <span class="row">
      {#if d.total > d.per_page}<span class="faint num">{range}</span>{/if}
      {#if q || filtered}<Btn label={t("Clear the filters")} kind="sm ghost" icon={FilterX} onclick={onClear} />{/if}
      <select class="select geo-who-sort" aria-label={t("Order")} value={sort} onchange={(e) => onSort(e.currentTarget.value)}>
        {#each SORTS as [v, l] (v)}<option value={v}>{t(l)}</option>{/each}
      </select>
    </span>
  </div>
  {#if d.players.length}
    <DataTable class="geo-who-table" headers={[t("Player"), t("Plays on"), t("First seen"), t("Last seen"), { label: t("Sign-ins"), cls: "num" }]}>
      {#each d.players as p (p.username)}<WhoRow {p} />{/each}
    </DataTable>
  {:else if !d.totals.accounts}
    <Empty icon={MonitorSmartphone} title={t("Nobody yet")}
      text={t("An account shows up here once it signs in with a version of the game that says what it runs on (0.14.0 or later).")} />
  {:else}
    <Empty icon={UserSearch} title={t("No players found")} text={q ? t("Try another name, or another filter.") : t("Nobody matches these filters.")} />
  {/if}
  {#if d.total > d.per_page}
    <nav class="pager" aria-label={tf("Page {n} of {total}", { n: pageNo + 1, total: pages })}>
      <span class="num">{range}</span>
      <div class="row">
        <Btn label={t("Previous")} kind="sm" icon={ChevronLeft} disabled={pageNo === 0} onclick={() => onPage(pageNo - 1)} />
        <span class="muted num">{tf("Page {n} of {total}", { n: pageNo + 1, total: pages })}</span>
        <button type="button" class="btn sm" disabled={pageNo + 1 >= pages} onclick={() => onPage(pageNo + 1)}>
          {t("Next")}
          <ChevronRight class="icon" aria-hidden="true" />
        </button>
      </div>
    </nav>
  {/if}
  <div class="card-foot geo-note">
    <CircleHelp class="icon" aria-hidden="true" />
    {t("The server keeps every platform an account signs in with since its version 0.14.4: an account seen only before that has the one it used last.")}
  </div>
</Card>
