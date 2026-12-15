<script lang="ts">
  import { ListChecks } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { REPORT_REASONS, reasonLook, reasonName } from "#lib/reasons.ts";
  import type { Report } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import "#lib/styles/moderation.css";

  /** The reports of the list by reason; a reason filters the list. */
  let { reports, reason, onReason }: { reports: Report[]; reason: string; onReason: (v: string) => void } = $props();

  const { t, fmtNum } = locale;
  const count = $derived.by(() => {
    // (No inherited names: a reason is whatever text the game sent.)
    const c: Record<string, number> = Object.create(null);
    for (const r of reports) c[r.reason] = (c[r.reason] || 0) + 1;
    return c;
  });
  const max = $derived(Math.max(1, ...Object.values(count)));
  // The game's reasons in their order, then any other.
  const rows = $derived.by(() => {
    const known = REPORT_REASONS.map(([v]) => v);
    return [...known, ...Object.keys(count).filter((k) => !known.includes(k))].filter((k) => count[k]);
  });
</script>

<Card>
  <CardHead title={t("By reason")} icon={ListChecks} />
  <ul class="mod-facets">
    {#each rows as k (k)}
      {@const [tone, Icon] = reasonLook(k)}
      {@const n = count[k] ?? 0}
      <li>
        <button type="button" class={["mod-facet", reason === k && "on"]} aria-pressed={reason === k} onclick={() => onReason(k)}>
          <span class={["mod-facet-icon", tone]} aria-hidden="true">
            <Icon class="icon" />
          </span>
          <span class="mod-facet-main">
            <span class="mod-facet-label">
              <span class="ellipsis">{reasonName(k)}</span>
              <b class="num">{fmtNum(n)}</b>
            </span>
            <span class={["meter", tone]} aria-hidden="true">
              <i style:width={(n / max) * 100 + "%"}></i>
            </span>
          </span>
        </button>
      </li>
    {/each}
  </ul>
</Card>
