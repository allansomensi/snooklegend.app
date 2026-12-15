<script lang="ts">
  import { CalendarClock, Power, Wrench, X } from "@lucide/svelte";
  import Planned from "#lib/components/maintenance/Planned.svelte";
  import PlanDialog from "#lib/components/maintenance/PlanDialog.svelte";
  import StopSteps from "#lib/components/maintenance/StopSteps.svelte";
  import OpsIcon from "#lib/components/schedule/OpsIcon.svelte";
  import { shortDate } from "#lib/components/schedule/schedule.ts";
  import StatusBadge from "#lib/components/schedule/StatusBadge.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { maintenanceAhead } from "#lib/ops.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import type { Maintenance, Maintenances } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** Planned stops of the server: the one to come, how a stop goes, and
   * those before. */
  const { t, fmtDate, fmtMinutes } = locale;
  const q = apiQuery<Maintenances>(() => "/maintenance", () => ({ refetchInterval: 15_000 }));

  const planned = $derived(q.data && maintenanceAhead(q.data.maintenance, q.data.now));
  const past = $derived((q.data?.maintenance ?? []).filter((m) => m !== planned));
  const canPlan = $derived(session.isAdmin && !planned);

  function plan() {
    if (q.data) dialogs.open(PlanDialog, { d: q.data });
  }
</script>

{#snippet planBtn()}
  <Btn label={t("Plan a stop")} kind="primary" icon={Wrench} onclick={plan} />
{/snippet}

{#snippet pastRow(m: Maintenance)}
  {@const off = m.status === "cancelled"}
  <tr class={[off && "ops-row-off"]}>
    <td class="nowrap">
      <span class="ops-past-title">
        <OpsIcon icon={off ? X : Power} tone={off ? "" : "success"} size="sm" />
        <span class="ops-past-text"><b class="num" title={fmtDate(m.at)}>{shortDate(m.at)}</b></span>
      </span>
    </td>
    <td class="num">{fmtMinutes(m.minutes)}</td>
    <td class="wrap">{#if m.message}{m.message}{:else}<span class="faint">—</span>{/if}</td>
    <td><StatusBadge status={m.status === "started" ? "done" : m.status} /></td>
    <td><PersonLink name={m.created_by} /></td>
  </tr>
{/snippet}

<Loaded queries={[q]}>
  {#snippet children([d])}
    <div>
      <PageHead title={t("Maintenance")} sub={t("A planned stop: players get a countdown, no new games start, the games in progress finish, the server restarts")}>
        <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
        {#if canPlan}{@render planBtn()}{/if}
      </PageHead>
      {#if d.draining}
        <div class="ops-lead">
          <AlertBox tone="warning" title={t("The server is restarting")} text={t("No new games start; the games in progress move to the next server.")} />
        </div>
      {/if}
      <div class="grid-main-side">
        {#if planned}
          <Planned m={planned} {d} />
        {:else}
          <Card class="ops-fill">
            <div class="empty-state ops-empty">
              <div class="empty-icon"><Power class="icon" aria-hidden="true" /></div>
              <b>{t("No maintenance planned")}</b>
              <span>{session.isAdmin ? t("Plan one to restart the server without cutting games short: players are warned well before.") : t("Only administrators plan one.")}</span>
              {#if canPlan}<div class="ops-empty-action">{@render planBtn()}</div>{/if}
            </div>
          </Card>
        {/if}
        <Card>
          <CardHead title={t("How a planned stop goes")} icon={CalendarClock} />
          <div class="card-body">
            <StopSteps m={planned} notices={d.notices_minutes} />
          </div>
        </Card>
      </div>
      <section class="section">
        <div class="section-head">
          <div class="ops-section-title"><h2>{t("Before")}</h2><span class="sub">{t("The latest 50")}</span></div>
        </div>
        <Card>
          {#if past.length}
            <DataTable headers={[t("When"), { label: t("Length"), cls: "num" }, t("Message"), t("Status"), t("Planned by")]}>
              {#each past as m (m.id)}{@render pastRow(m)}{/each}
            </DataTable>
          {:else}
            <Empty icon={CalendarClock} title={t("None yet")} text={t("Stops planned here are kept in this list.")} compact />
          {/if}
        </Card>
      </section>
    </div>
  {/snippet}
</Loaded>
