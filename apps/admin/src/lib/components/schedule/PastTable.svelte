<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import Card from "#lib/ui/Card.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import "#lib/styles/ops.css";
  import OpsIcon from "./OpsIcon.svelte";
  import { shortDate, type PastRow } from "./schedule.ts";
  import StatusBadge from "./StatusBadge.svelte";

  /** Things that ended or were called off, a line each. */
  let { rows, label }: { rows: PastRow[]; label: string } = $props();

  const { t, fmtDate, fmtDuration } = locale;
</script>

<Card>
  <DataTable headers={[label, t("When"), { label: t("Length"), cls: "num" }, t("Status"), t("Scheduled by")]}>
    {#each rows as r (r.key)}
      <tr class={[r.status === "cancelled" && "ops-row-off"]}>
        <td>
          <span class="ops-past-title">
            <OpsIcon icon={r.icon} tone={r.tone} size="sm" />
            <span class="ops-past-text">
              <b>{r.title}</b>
              {#if r.what}<span class="faint">{r.what}</span>{/if}
            </span>
          </span>
        </td>
        <td class="nowrap" title={fmtDate(r.starts) + " → " + fmtDate(r.ends)}><span class="num">{shortDate(r.starts)}</span></td>
        <td class="nowrap num">{fmtDuration(r.ends - r.starts)}</td>
        <td><StatusBadge status={r.status} /></td>
        <td><PersonLink name={r.by} /></td>
      </tr>
    {/each}
  </DataTable>
</Card>
