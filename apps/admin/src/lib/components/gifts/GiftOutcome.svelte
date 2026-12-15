<script lang="ts">
  import { Check, ListChecks, Search, TriangleAlert } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";
  import type { BatchResult } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import { playerHref } from "#lib/words.ts";

  /** What a check found, or what was given. */
  let { r, done = false }: { r: BatchResult; done?: boolean } = $props();

  const { t, tn, fmtNum } = locale;
  const count = $derived(done ? r.given?.length || 0 : r.players || 0);
</script>

<!-- Names as chips: links to the players, or struck out (nobody's). -->
{#snippet names(list: string[], nobody: boolean)}
  <div class="item-chips">
    {#each list as n (n)}
      {#if nobody}<span class="item-chip plain bad">{n}</span>{:else}<a class="item-chip plain" href={playerHref(n)}>{n}</a>{/if}
    {/each}
  </div>
{/snippet}

<Card class={["ops-outcome", done && "done"]}>
  <CardHead title={done ? t("Given") : t("The check")} sub={done ? undefined : t("Nothing was given yet")} icon={done ? Check : ListChecks} />
  <div class="card-body stack">
    <div class="stats-row">
      <div><b class={{ "tone-success": count }}>{fmtNum(count)}</b><span>{done ? t("Players given") : t("Players found")}</span></div>
      <div><b class={{ "tone-danger": r.unknown.length }}>{fmtNum(r.unknown.length)}</b><span>{t("Unknown names")}</span></div>
      <div><b class={{ "tone-warning": r.already_own.length }}>{fmtNum(r.already_own.length)}</b><span>{t("Have the item")}</span></div>
    </div>
    {#if r.unknown.length}
      <div class="stack tight">
        <AlertBox tone="warning" title={tn(r.unknown.length, "{n} name is nobody's", "{n} names are nobody's")} text={t("No account (or a deleted one): they get nothing.")} />
        {@render names(r.unknown, true)}
      </div>
    {/if}
    {#if r.already_own.length}
      <div class="stack tight">
        <span class="row muted">
          <TriangleAlert class="icon tone-warning" aria-hidden="true" />{tn(r.already_own.length, "{n} has the item already (gets the rest)", "{n} have the item already (get the rest)")}
        </span>
        {@render names(r.already_own, false)}
      </div>
    {/if}
    {#if done && r.given?.length}{@render names(r.given, false)}{/if}
    {#if !done && !r.players}<AlertBox tone="danger" title={t("Nobody to give to")} />{/if}
    <span class="hint row"><Search class="icon" aria-hidden="true" />{t("Coins and VIP days go to everyone found.")}</span>
  </div>
</Card>
