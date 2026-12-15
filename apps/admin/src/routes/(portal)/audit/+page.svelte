<script lang="ts" module>
  import { saveFile } from "#lib/download.ts";
  import type { AuditEntry } from "#lib/types.ts";

  interface AuditPage {
    entries: AuditEntry[];
    next?: number | null;
  }

  /** The log as a spreadsheet: never a formula in a cell. */
  function exportCsv(entries: AuditEntry[]) {
    const cell = (v: unknown) => {
      let s = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replaceAll('"', '""') + '"';
    };
    const lines = [["id", "when", "staff", "action", "target", "details"].join(",")].concat(
      entries.map((e) => [e.id, new Date(e.at * 1000).toISOString(), e.staff, e.action, e.target, e.details].map(cell).join(",")),
    );
    saveFile("snook-legend-audit-" + new Date().toISOString().slice(0, 10) + ".csv", new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
  }
</script>

<script lang="ts">
  import { Download, FileText, X } from "@lucide/svelte";
  import { createInfiniteQuery, keepPreviousData } from "@tanstack/svelte-query";
  import { api } from "#lib/api.ts";
  import { AUDIT, AUDIT_GROUPS, auditLabel, dayLabel, isKnownAction } from "#lib/audit.ts";
  import Entry from "#lib/components/audit/Entry.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { DebouncedParam, param, setParams } from "#lib/params.svelte.ts";
  import "#lib/styles/moderation.css";
  import { toast } from "#lib/toasts.svelte.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import ErrorPage from "#lib/ui/ErrorPage.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import PageLoading from "#lib/ui/PageLoading.svelte";

  /** Every staff action, newest first, by day: searched and filtered by the
   * address (`q`, `action`, `target`), a page at a time. */
  const { t, tf, tn } = locale;
  const search = new DebouncedParam("q", 350);
  const q = $derived(param("q"));
  const action = $derived(param("action"));
  const target = $derived(param("target"));

  const log = createInfiniteQuery(() => {
    const filters = { q, action, target };
    return {
      queryKey: ["/audit", filters.q, filters.action, filters.target],
      initialPageParam: null as number | null,
      queryFn: ({ pageParam, signal }) =>
        api<AuditPage>("/audit?" + new URLSearchParams({ ...filters, ...(pageParam ? { before: String(pageParam) } : {}) }), { signal }),
      getNextPageParam: (last: AuditPage) => last.next ?? undefined,
      placeholderData: keepPreviousData,
    };
  });

  const entries = $derived(log.data?.pages.flatMap((p) => p.entries) ?? []);
  // The entries by the viewer's day, newest first (as they come).
  const days = $derived.by(() => {
    const out: AuditEntry[][] = [];
    for (const e of entries) {
      const last = out.at(-1);
      if (last && new Date(last[0].at * 1000).toDateString() === new Date(e.at * 1000).toDateString()) last.push(e);
      else out.push([e]);
    }
    return out;
  });
  const byName = (a: string, b: string) => auditLabel(a).localeCompare(auditLabel(b), locale.lang);
  const grouped = new Set(AUDIT_GROUPS.flatMap(([, as]) => as));
  const others = $derived(Object.keys(AUDIT).filter((a) => !grouped.has(a)).toSorted(byName));
  const filtered = $derived(!!(q || action || target));

  async function loadMore() {
    const r = await log.fetchNextPage();
    if (r.isError) toast(r.error.message, "error");
  }

  function clearFilters() {
    search.set("");
    void setParams({ q: null, action: null, target: null });
  }
</script>

<div>
  <PageHead title={t("Audit log")} sub={t("Every staff action, newest first")}>
    <Btn label={t("Export CSV")} icon={Download} disabled={!entries.length}
      title={tn(entries.length, "{n} entry shown, as a spreadsheet", "{n} entries shown, as a spreadsheet")} onclick={() => exportCsv(entries)} />
  </PageHead>
  <div class="toolbar">
    <input class="input wide" type="search" placeholder={t("Staff, player or words")} aria-label={t("Search")} value={search.value}
      oninput={(e) => search.set(e.currentTarget.value)} />
    <select class="select mod-action-select" aria-label={t("Action")} value={action} onchange={(e) => setParams({ action: e.currentTarget.value })}>
      <option value="">{t("Every action")}</option>
      {#each AUDIT_GROUPS as [label, actions] (label)}
        <optgroup label={t(label)}>
          {#each actions.toSorted(byName) as a (a)}<option value={a}>{auditLabel(a)}</option>{/each}
        </optgroup>
      {/each}
      {#each others as a (a)}<option value={a}>{auditLabel(a)}</option>{/each}
      {#if action && !isKnownAction(action)}<option value={action}>{action}</option>{/if}
    </select>
    {#if target}
      <span class="mod-filter-chip">
        {tf("Player: {name}", { name: target })}
        <Btn label={t("Clear")} kind="sm ghost" icon={X} iconOnly onclick={() => setParams({ target: null })} />
      </span>
    {/if}
    {#if filtered}<Btn label={t("Clear the filters")} kind="ghost" icon={X} onclick={clearFilters} />{/if}
  </div>
  {#if log.isError && !log.data}
    <ErrorPage error={log.error} onRetry={() => void log.refetch()} />
  {:else if !log.data}
    <PageLoading />
  {:else}
    <Card class={["mod-audit-card", log.isFetching && !log.isFetchingNextPage && "fetching"]}>
      {#if entries.length}
        <div class="mod-audit">
          {#each days as list (list[0].id)}
            <!-- One day of the log: its name as a heading (a screen reader
                 goes from day to day), then its entries. -->
            <div class="mod-audit-day">
              <h3 class="mod-day">
                <span>{dayLabel(list[0].at)}</span>
              </h3>
              <ol class="mod-entries">
                {#each list as e (e.id)}<Entry {e} />{/each}
              </ol>
            </div>
          {/each}
        </div>
        <div class="pager">
          <span>{tn(entries.length, "{n} entry shown", "{n} entries shown")}</span>
          {#if log.hasNextPage}
            <Btn label={t("Load more")} kind="sm" busy={log.isFetchingNextPage} onclick={() => void loadMore()} />
          {:else}
            <span class="faint">{t("The beginning of the log")}</span>
          {/if}
        </div>
      {:else}
        <Empty icon={FileText} title={filtered ? t("Nothing found") : t("Nothing yet")}
          text={filtered ? t("Try other words or another action.") : t("Every staff action is written here.")} />
      {/if}
    </Card>
  {/if}
</div>
