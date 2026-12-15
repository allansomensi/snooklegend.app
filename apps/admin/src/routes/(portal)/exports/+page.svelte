<script lang="ts" module>
  import { ChartColumn, Coins, CreditCard, Trophy, Users, type LucideIcon } from "@lucide/svelte";
  import type { ExportKind } from "#lib/download.ts";
  import { msg } from "#lib/i18n/index.ts";
  import { toDateInput } from "#lib/ops.ts";

  /** Each file: what it holds, its icon and tone, its name and what is in it. */
  const KINDS: [ExportKind, LucideIcon, string, string, string][] = [
    ["players", Users, "info", msg("Players"), msg("Accounts made in the range: name, profile country, role, when made and last seen, each rating and record.")],
    ["matches", Trophy, "success", msg("Games"), msg("Games finished in the range: the players, rules, rated or not, the winner, how it ended, rating changes.")],
    ["purchases", CreditCard, "violet", msg("Purchases"), msg("Payments in the range: who, what, coins, amount and currency, refunded or test.")],
    ["ledger", Coins, "warning", msg("Coin ledger"), msg("Every coin credited or taken in the range, with the reason.")],
    ["daily", ChartColumn, "accent", msg("Daily numbers"), msg("A line per day: active players, games, new players, coins made and spent.")],
  ];

  /** The local day `offset` days from today, as a date field. */
  function day(offset: number): string {
    const d = new Date();
    return toDateInput(new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset));
  }
</script>

<script lang="ts">
  import { CalendarRange, Download, FileSpreadsheet, Lock, ShieldCheck } from "@lucide/svelte";
  import OpsIcon from "#lib/components/schedule/OpsIcon.svelte";
  import { downloadExport, exportName } from "#lib/download.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { exportRange } from "#lib/ops.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import { toast } from "#lib/toasts.svelte.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";

  /** CSV files of the data for a range of days (administrators). */
  const { t, tf, tn, fmtDateOnly } = locale;
  const uid = $props.id();
  const from = $derived(param("from", day(-29)));
  const to = $derived(param("to", day(0)));
  let busy = $state<ExportKind | null>(null);
  const range = $derived(exportRange(from, to));
  const days = $derived(range ? Math.round((range[1] - range[0]) / 86400) : 0);
  const presets: [string, string, string][] = $derived.by(() => {
    const now = new Date();
    return [
      [t("Last 7 days"), day(-6), day(0)],
      [t("Last 30 days"), day(-29), day(0)],
      [t("This month"), toDateInput(new Date(now.getFullYear(), now.getMonth(), 1)), day(0)],
      [t("Last month"), toDateInput(new Date(now.getFullYear(), now.getMonth() - 1, 1)), toDateInput(new Date(now.getFullYear(), now.getMonth(), 0))],
      [t("This year"), toDateInput(new Date(now.getFullYear(), 0, 1)), day(0)],
    ];
  });

  async function go(kind: ExportKind) {
    if (!range || busy) return;
    busy = kind;
    try {
      await downloadExport(kind, range[0], range[1]);
      toast(t("Download started."));
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), "error");
    }
    busy = null;
  }
</script>

<div>
  <PageHead title={t("Exports")} sub={t("The data as CSV, for a spreadsheet · every export is in the audit log")} />
  {#if !session.isAdmin}
    <Card><Empty icon={Lock} title={t("Visible to administrators only")} text={t("Exports hold players' data and money.")} /></Card>
  {:else}
    <div class="grid-aside ops-exports">
      <Card>
        <CardHead title={t("Files")} sub={range ? tf("From {from} to {to}", { from: fmtDateOnly(range[0]), to: fmtDateOnly(range[1] - 1) }) : t("Choose a first day before the last.")} icon={FileSpreadsheet} />
        <div class="ops-files">
          {#each KINDS as [kind, icon, tone, label, text] (kind)}
            <div class="ops-file">
              <OpsIcon {icon} {tone} />
              <div class="ops-file-main">
                <b>{t(label)}</b>
                <span class="muted">{t(text)}</span>
                <span class="faint mono ellipsis">{range ? exportName(kind, range[0], range[1]) : kind + ".csv"}</span>
              </div>
              <Btn label={t("Download")} kind={busy === kind ? "primary" : ""} icon={busy === kind ? undefined : Download} busy={busy === kind}
                disabled={!range || (!!busy && busy !== kind)} onclick={() => void go(kind)} />
            </div>
          {/each}
        </div>
      </Card>
      <div class="stack">
        <Card>
          <CardHead title={t("Range")} sub={t("Whole days in your time zone")} icon={CalendarRange} />
          <div class="card-body stack">
            <div class="chips" role="group" aria-label={t("Quick picks")}>
              {#each presets as [label, a, b] (label)}
                {@const on = from === a && to === b}
                <button type="button" aria-pressed={on} class={["chip", on && "on"]} onclick={() => void setParams({ from: a, to: b })}>{label}</button>
              {/each}
            </div>
            <div class="grid-2">
              <div class="field">
                <label class="label" for={uid + "-f"}>{t("From")}</label>
                <input id={uid + "-f"} class={["input", !range && "invalid"]} type="date" value={from} max={to} oninput={(e) => void setParams({ from: e.currentTarget.value })} />
              </div>
              <div class="field">
                <label class="label" for={uid + "-t"}>{t("To (included)")}</label>
                <input id={uid + "-t"} class={["input", !range && "invalid"]} type="date" value={to} min={from} oninput={(e) => void setParams({ to: e.currentTarget.value })} />
              </div>
            </div>
            {#if range}
              <div class="hint">{tf("From {from} to {to}, whole days in your time zone.", { from: fmtDateOnly(range[0]), to: fmtDateOnly(range[1] - 1) })} {tn(days, "{n} day", "{n} days")}.</div>
            {:else}
              <AlertBox tone="danger" title={t("Choose a first day before the last.")} />
            {/if}
          </div>
        </Card>
        <Card>
          <CardHead title={t("About the files")} icon={ShieldCheck} />
          <div class="card-body">
            <ul class="ops-howto ops-bullets">
              <li>{t("Comma-separated, a header line, UTF-8; no cell is ever read as a formula.")}</li>
              <li>{t("Every export is kept in the audit log, with who made it and the range.")}</li>
              <li>{t("They hold players' data: keep them safe and delete them when done.")}</li>
            </ul>
          </div>
        </Card>
      </div>
    </div>
  {/if}
</div>
