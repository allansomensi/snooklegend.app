<script lang="ts" module>
  type Status = "open" | "actioned" | "dismissed" | "all";
</script>

<script lang="ts">
  import { CircleCheck, Flag, X } from "@lucide/svelte";
  import ReportCard from "#lib/components/ReportCard.svelte";
  import HowAnswers from "#lib/components/reports/HowAnswers.svelte";
  import MostReported from "#lib/components/reports/MostReported.svelte";
  import ReasonSummary from "#lib/components/reports/ReasonSummary.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { overviewQuery } from "#lib/overview.svelte.ts";
  import { DebouncedParam, param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { REPORT_REASONS } from "#lib/reasons.ts";
  import type { Report } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";
  import "#lib/styles/moderation.css";

  /** The players' reports: the open ones first, by status, reason or
   * player, with what each answer does. */
  const { t, tf, tn, fmtNum } = locale;
  const status = $derived((param("status", "open") || "open") as Status);
  const reason = $derived(param("reason"));
  const who = new DebouncedParam("q");
  const term = $derived(param("q").toLowerCase());
  const q = apiQuery<{ reports: Report[] }>(
    () => "/reports?" + new URLSearchParams({ status }),
    () => ({ refetchInterval: 60_000, placeholderData: (prev) => prev }),
  );
  // The open reports' count, as the bars show it (the same request, shared).
  const overview = overviewQuery();
  const filtered = $derived(!!(reason || term));
  const openNow = $derived(status === "open" && q.data && !q.isPlaceholderData ? q.data.reports.length : overview.data?.stored.open_reports);

  /** How many reports of the list are about each player. */
  function aboutCounts(reports: Report[]): Record<string, number> {
    // (No inherited names: a player may be called "constructor".)
    const about: Record<string, number> = Object.create(null);
    for (const r of reports) about[r.target] = (about[r.target] || 0) + 1;
    return about;
  }
  const matches = (r: Report) => (!reason || r.reason === reason) && (!term || r.target.toLowerCase().includes(term) || r.reporter.toLowerCase().includes(term));

  function byPlayer(name: string) {
    who.set(name);
    void setParams({ q: name });
  }
  function clearFilters() {
    who.set("");
    void setParams({ reason: null, q: null });
  }
</script>

<Loaded queries={[q]}>
  {#snippet children([d])}
    {@const about = aboutCounts(d.reports)}
    {@const shown = d.reports.filter(matches)}
    <!-- Another status asked: the list on screen stays, faded, until it comes. -->
    {@const stale = q.isPlaceholderData}
    <div>
      <PageHead
        title={t("Reports")}
        sub={stale
          ? " "
          : status === "open"
            ? d.reports.length
              ? tn(d.reports.length, "{n} report waiting for review", "{n} reports waiting for review")
              : t("No report waits for review.")
            : tn(d.reports.length, "{n} report", "{n} reports")}
      >
        <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
      </PageHead>
      <div class="toolbar mod-toolbar">
        <Segmented
          name={t("Status")}
          value={status}
          onChange={(v) => void setParams({ status: v === "open" ? null : v })}
          options={[["open", t("Open"), openNow], ["actioned", t("Action taken")], ["dismissed", t("Dismissed")], ["all", t("All")]]}
        />
        <select class="select" aria-label={t("Reason")} value={reason} onchange={(e) => void setParams({ reason: e.currentTarget.value })}>
          <option value="">{t("Every reason")}</option>
          {#each REPORT_REASONS as [v, l] (v)}
            <option value={v}>{t(l)}</option>
          {/each}
        </select>
        <input class="input wide" type="search" placeholder={t("Player (reported or reporting)")} aria-label={t("Search")} value={who.value}
          oninput={(e) => who.set(e.currentTarget.value)} />
        {#if filtered}
          <Btn label={t("Clear the filters")} kind="ghost" icon={X} onclick={clearFilters} />
        {/if}
      </div>
      <div class={["mod-triage", stale && "stale"]} aria-busy={stale || undefined}>
        <div class="stack mod-queue">
          {#if filtered && d.reports.length}
            <div class="mod-results" aria-live="polite">
              {tf("{shown} of {total} shown", { shown: fmtNum(shown.length), total: fmtNum(d.reports.length) })}
            </div>
          {/if}
          {#each shown as r (r.id)}
            <ReportCard {r} about={about[r.target]} onPlayer={term === r.target.toLowerCase() ? undefined : byPlayer} />
          {:else}
            <Card>
              {#if status === "open" && !filtered}
                <Empty icon={CircleCheck} title={t("All caught up")} text={t("Players' reports show here as they come in.")} />
              {:else}
                <Empty icon={Flag} title={t("No reports here")} text={filtered ? t("Try another name, or another filter.") : null} />
              {/if}
            </Card>
          {/each}
        </div>
        <aside class="stack mod-side" aria-label={t("Summary")}>
          {#if d.reports.length}
            <ReasonSummary reports={d.reports} {reason} onReason={(v) => void setParams({ reason: v === reason ? null : v })} />
          {/if}
          <MostReported {about} current={term} onPlayer={byPlayer} />
          <HowAnswers />
        </aside>
      </div>
    </div>
  {/snippet}
</Loaded>
