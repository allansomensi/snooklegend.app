<script lang="ts" module>
  import { msg } from "#lib/i18n/index.ts";

  /** Where coins come from and go, by the ledger's kind. */
  const FLOW: Record<string, string> = {
    buy: msg("Bought in the shop"), gift: msg("Gifts to friends"), daily: msg("Daily bonus and challenge"), game: msg("Games played"),
    league: msg("Leagues reached"), level: msg("Levels reached"), staff: msg("Given by the staff"), refund: msg("Refunds"),
    tournament: msg("Tournament entries"), prize: msg("Tournament prizes"), mission: msg("Missions"), pack: msg("Coin packs bought"),
    welcome: msg("Welcome pack"), vip: msg("VIP"), auction: msg("Auctions"), other: msg("Other"),
  };
</script>

<script lang="ts">
  import { ArrowDownRight, ArrowUpRight } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";
  import type { Economy } from "#lib/types.ts";
  import DataTable from "#lib/ui/DataTable.svelte";

  /** Coins given and taken, by reason: a bar each way. */
  let { flows }: { flows: Economy["economy"]["flows"] } = $props();

  const { t, fmtNum } = locale;
  const max = $derived(Math.max(1, ...flows.map((f) => Math.max(f.credited, f.debited))));
  const sorted = $derived([...flows].sort((a, b) => b.credited + b.debited - (a.credited + a.debited)));
</script>

{#snippet flow(n: number, dir: "in" | "out")}
  {#if n}
    <span class="ops-flow {dir}">
      <span class="ops-flow-v">
        {#if dir === "in"}<ArrowUpRight class="icon" aria-hidden="true" />{:else}<ArrowDownRight class="icon" aria-hidden="true" />{/if}{fmtNum(n)}
      </span>
      <span class="ops-flow-track" aria-hidden="true"><i style:width={(n * 100) / max + "%"}></i></span>
    </span>
  {:else}
    <span class="faint">—</span>
  {/if}
{/snippet}

<DataTable headers={[t("Reason"), { label: t("Given"), cls: "num" }, { label: t("Taken"), cls: "num" }, { label: t("Entries"), cls: "num" }]}>
  {#each sorted as f (f.kind)}
    <tr>
      <td>
        <span class="ops-past-text">
          <b>{t(Object.hasOwn(FLOW, f.kind) ? FLOW[f.kind] : f.kind)}</b>
          <span class="faint mono">{f.kind}</span>
        </span>
      </td>
      <td class="num ops-flow-cell">{@render flow(f.credited, "in")}</td>
      <td class="num ops-flow-cell">{@render flow(f.debited, "out")}</td>
      <td class="num">{fmtNum(f.entries)}</td>
    </tr>
  {/each}
</DataTable>
