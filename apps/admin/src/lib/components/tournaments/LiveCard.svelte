<script lang="ts">
  import { Radio, Trophy, X } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import ItemPrize from "#lib/components/events/ItemPrize.svelte";
  import OpsIcon from "#lib/components/schedule/OpsIcon.svelte";
  import { shortDate, when } from "#lib/components/schedule/schedule.ts";
  import StatusBadge from "#lib/components/schedule/StatusBadge.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { OfficialLive } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import Meter from "#lib/ui/Meter.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";

  /** An official tournament open for sign-up or being played: its seats
   * taken, prize pool and time, with a way to call it off while players
   * sign up (administrators). */
  let { x, now }: { x: OfficialLive; now: number } = $props();

  const { t, tf, fmtNum, fmtDate, ago } = locale;
  const refresh = useRefresh();
  const busy = new Busy();
  const running = $derived(x.state === "running");
  const full = $derived(x.size > 0 ? Math.min(100, (x.players * 100) / x.size) : 0);
  // Its start and end, once known; the end while it is being played.
  const span = $derived(x.starts_at && x.ends_at ? { starts: x.starts_at, ends: x.ends_at } : null);
  const next = $derived(span && (running ? span.ends : span.starts));
  const p = $derived(running && span ? Math.max(0, Math.min(100, ((now - span.starts) * 100) / Math.max(1, span.ends - span.starts))) : null);

  async function cancel() {
    const ok = await dialogs.confirm({
      title: tf("Call off “{name}”?", { name: x.name }),
      text: t("Every entry fee goes back and the players are told. It can't be undone."),
      confirm: t("Call off the tournament"),
    });
    if (ok && (await busy.run(() => attempt(() => api("/tournaments/" + seg(x.id) + "/cancel", { method: "POST" }), t("Tournament called off."))))) void refresh();
  }
</script>

<article class="card ops-card">
  <div class="ops-card-main">
    <div class="ops-card-head">
      <OpsIcon icon={Trophy} tone={running ? "success" : "warning"} />
      <div class="ops-card-title">
        <div class="ops-card-name">
          <h3>{x.name}</h3>
          <StatusBadge status={x.state} />
        </div>
        <div class="ops-card-what">
          <span class="badges">
            <RulesBadge rules={x.rules} />
            <Badge>{x.format === "arena" ? t("Arena") : tf("Knockout · {n} seats", { n: x.size })}</Badge>
          </span>
          {x.entry_fee ? tf("entry {n} coins", { n: fmtNum(x.entry_fee) }) : t("free entry")}
        </div>
        {#if x.item_prize}<div class="ops-card-body"><ItemPrize code={x.item_prize} /></div>{/if}
      </div>
    </div>
    <div class="ops-figures cols-3">
      <div>
        <span>{t("Players")}</span>
        <b>{tf("{n} of {size}", { n: fmtNum(x.players), size: fmtNum(x.size) })}</b>
        <Meter value={full} tone={running ? "success" : "warning"} label={t("Players")} />
      </div>
      <div>
        <span>{t("Prize pool")}</span>
        <b>{fmtNum(x.prize_pool)}</b>
        <small>{x.prizes.length ? tf("champion {first} · runner-up {second}", { first: fmtNum(x.prizes[0] || 0), second: fmtNum(x.prizes[1] || 0) }) : t("coins")}</small>
      </div>
      <div>
        <span>{running ? t("Ends") : t("Starts")}</span>
        <b class="num">{next ? ago(next) : "—"}</b>
        <small title={next ? fmtDate(next) : undefined}>{next ? shortDate(next) : ""}</small>
      </div>
    </div>
  </div>
  {#if p !== null && span}
    <div class="ops-card-progress">
      <div class="ops-bar success" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)} aria-label={when("live", span.starts, span.ends)}>
        <i style:width={Math.max(1, p) + "%"}></i>
      </div>
    </div>
  {/if}
  <div class="ops-card-foot">
    <span>{running ? t("Being played now") : t("Open for sign-up in the game")}</span>
    <div class="ops-card-actions">
      <a class="btn sm" href="/live?tab=tournaments"><Radio class="icon" aria-hidden="true" />{t("See it live")}</a>
      {#if session.isAdmin && x.state === "registering"}
        <Btn label={t("Call off the tournament")} kind="sm danger-soft" icon={X} busy={busy.busy} onclick={() => void cancel()} />
      {/if}
    </div>
  </div>
</article>
