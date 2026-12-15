<script lang="ts">
  import { BellRing, Check, Eye, Power, X } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import OpsIcon from "#lib/components/schedule/OpsIcon.svelte";
  import StatusBadge from "#lib/components/schedule/StatusBadge.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { countdownParts } from "#lib/ops.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { Maintenance, Maintenances } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";

  /** The stop planned: the countdown to it, the message players see, the
   * lounge notices sent and to come, with a way to call it off
   * (administrators). */
  let { m, d }: { m: Maintenance; d: Maintenances } = $props();

  const { t, tf, tn, fmtDate, fmtMinutes, fmtNum, ago } = locale;
  const refresh = useRefresh();
  const busy = new Busy();
  // Now, kept current every second (the countdown).
  let now = $state(Date.now() / 1000);
  $effect(() => {
    const h = setInterval(() => (now = Date.now() / 1000), 1000);
    return () => clearInterval(h);
  });
  /** Seconds from now to the stop. */
  const left = $derived(m.at - now);
  const [days, hours, minutes, seconds] = $derived(countdownParts(left));
  const started = $derived(m.status !== "scheduled");
  const pad = (n: number) => String(n).padStart(2, "0");

  async function cancel() {
    const ok = await dialogs.confirm({
      title: t("Call off the maintenance?"),
      text: t("The players' countdown banner goes away at once and no more lounge notices are sent."),
      confirm: t("Call it off"),
      tone: "warning",
    });
    if (ok && (await busy.run(() => attempt(() => api("/maintenance/" + seg(m.id) + "/cancel", { method: "POST" }), t("Maintenance called off."))))) void refresh();
  }
</script>

<article class="card ops-card ops-maint">
  <div class="ops-card-main ops-maint-main">
    <div class="ops-card-head">
      <OpsIcon icon={Power} tone="warning" />
      <div class="ops-card-title">
        <div class="ops-card-name">
          <h3>{t("Planned stop")}</h3>
          <StatusBadge status={m.status} />
        </div>
        <div class="ops-card-what num">{fmtDate(m.at)} · {tf("for about {time}", { time: fmtMinutes(m.minutes) })}</div>
      </div>
    </div>
    <div class="ops-countdown" role="timer" aria-live="off" aria-label={t("Time left")}>
      {#if started}
        <b class="ops-countdown-now">{m.status === "due" ? t("Stopping now: no new games, the games in progress finish") : t("Under way")}</b>
      {:else}
        {#if days}<span><b>{fmtNum(days)}</b><small>{t("d")}</small></span>{/if}
        <span><b>{pad(hours)}</b><small>{t("h")}</small></span>
        <span><b>{pad(minutes)}</b><small>{t("min")}</small></span>
        <span><b>{pad(seconds)}</b><small>{t("s")}</small></span>
      {/if}
    </div>
    {#if m.message}
      <div class="ops-preview">
        <span class="ops-preview-label"><Eye class="icon" aria-hidden="true" />{t("The message players see")}</span>
        <span>{m.message}</span>
      </div>
    {/if}
    <div class="field">
      <span class="label">{t("Lounge notices")}</span>
      <div class="badges">
        {#each d.notices_minutes as n (n)}
          {@const sent = left <= n * 60}
          <span class={["badge", sent ? "success" : "outline"]}>
            {#if sent}<Check class="icon" aria-hidden="true" />{:else}<BellRing class="icon" aria-hidden="true" />{/if}{tn(n, "{n} minute before", "{n} minutes before")}
          </span>
        {/each}
      </div>
    </div>
  </div>
  <div class="ops-card-foot">
    <span>{tf("Planned by {name}", { name: m.created_by })} · {ago(m.created_at)}</span>
    {#if session.isAdmin && m.status === "scheduled"}
      <div class="ops-card-actions"><Btn label={t("Call it off")} kind="sm danger-soft" icon={X} busy={busy.busy} onclick={() => void cancel()} /></div>
    {/if}
  </div>
</article>
