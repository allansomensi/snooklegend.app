<script lang="ts">
  import { nowSecs } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { maintenanceAhead } from "#lib/ops.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { Maintenances, Metrics, Overview } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import HealthRow from "#lib/ui/HealthRow.svelte";

  /** The server's health in a few lines. */
  let { o, m }: { o: Overview; m: Metrics } = $props();
  const { t, tf, tn, fmtDuration, ago } = locale;
  const maint = apiQuery<Maintenances>(() => "/maintenance", () => ({ refetchInterval: 60_000 }));
  const planned = $derived(maintenanceAhead(maint.data?.maintenance, nowSecs()));
</script>

<Card>
  <CardHead title={t("The server")}><a class="btn sm ghost" href="/system">{t("Details")}</a></CardHead>
  <div class="card-body health">
    <HealthRow ok={o.persistent} text={o.persistent ? t("Saved in the database") : t("Kept in memory only")} />
    <HealthRow ok={!m.draining} text={m.draining ? t("Restarting: no new games") : t("Taking new games")} />
    <HealthRow ok text={tf("Up for {time}", { time: fmtDuration(o.uptime_secs) })} side={"v" + o.version} />
    <HealthRow ok text={tn(o.addresses, "Players online from {n} address", "Players online from {n} addresses")} />
    {#if maint.data}
      <HealthRow ok={!planned} warnOnly text={planned ? tf("Maintenance {when}", { when: ago(planned.at) }) : t("No maintenance planned")} />
    {/if}
    {#if o.motd}
      <div class="preview-box"><span class="faint">{t("Welcome message")}</span>{o.motd}</div>
    {/if}
  </div>
</Card>
