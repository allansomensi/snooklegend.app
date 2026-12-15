<script lang="ts">
  import { Gavel, X } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import ItemLabel from "#lib/components/items/ItemLabel.svelte";
  import RarityBadge from "#lib/components/items/RarityBadge.svelte";
  import ScheduleCard from "#lib/components/schedule/ScheduleCard.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { Auction, Rarity } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";

  /** An auction open or to come: its leading bid, the next one, the latest
   * bids, with a way to call it off (administrators). */
  let { a, now, rarity }: { a: Auction; now: number; rarity?: Rarity | undefined } = $props();

  const { t, tf, tn, fmtNum } = locale;
  const refresh = useRefresh();
  const busy = new Busy();
  let all = $state(false);
  const next = $derived(a.leader ? a.bid + a.min_increment : a.min_bid);
  const bids = $derived(all ? a.latest_bids : a.latest_bids.slice(0, 3));
  // Bidders, from the latest bids (the server sends 20): "at least" when more were made.
  const bidders = $derived(new Set(a.latest_bids.map((b) => b.username)).size);

  async function cancel() {
    const ok = await dialogs.confirm({
      title: tf("Call off the auction of {item}?", { item: a.name || a.code }),
      text: a.leader
        ? tf("{name} gets their {n} coins back; nobody gets the item. The bidders see it was called off.", { name: a.leader, n: fmtNum(a.bid) })
        : t("Nobody has bid yet; nobody gets the item."),
      confirm: t("Call off the auction"),
    });
    if (ok && (await busy.run(() => attempt(() => api("/auctions/" + seg(a.id) + "/cancel", { method: "POST" }), t("Auction called off."))))) void refresh();
  }
</script>

{#snippet title()}
  <span class="ops-auction-title"><ItemLabel code={a.code} name={a.name} {rarity} showCode={false} /><RarityBadge {rarity} /></span>
{/snippet}

{#snippet what()}
  <span class="mono faint">{a.code}</span>
{/snippet}

{#snippet actions()}
  <Btn label={t("Call off the auction")} kind="sm danger-soft" icon={X} busy={busy.busy} onclick={() => void cancel()} />
{/snippet}

<ScheduleCard icon={Gavel} tone={a.state === "open" ? "violet" : "info"} progressTone="violet" {title} {what}
  status={a.state} starts={a.starts_at} ends={a.ends_at} {now} cancelledAt={a.cancelled_at} by={a.created_by} at={a.created_at}
  actions={session.isAdmin && (a.state === "open" || a.state === "coming") ? actions : undefined}>
  <div class="ops-figures cols-3">
    <div>
      <span>{a.leader ? t("Leading bid") : t("Least bid")}</span>
      <b>{fmtNum(a.leader ? a.bid : a.min_bid)}</b>
      {#if a.leader}<PersonLink name={a.leader} />{:else}<small>{t("no bid yet")}</small>{/if}
    </div>
    <div>
      <span>{t("Next bid")}</span>
      <b>{fmtNum(next)}</b>
      <small>{tf("raises of {n}", { n: fmtNum(a.min_increment) })}</small>
    </div>
    <div>
      <span>{t("Bids")}</span>
      <b>{fmtNum(a.bids)}</b>
      <small>{a.bids > a.latest_bids.length ? tf("{n}+ bidders", { n: fmtNum(bidders) }) : tn(bidders, "{n} bidder", "{n} bidders")}</small>
    </div>
  </div>
  {#if a.latest_bids.length}
    <div class="ops-bids">
      <table class="data compact">
        <thead><tr><th>{t("Bidder")}</th><th class="num">{t("Bid")}</th><th>{t("When")}</th></tr></thead>
        <tbody>
          {#each bids as b, k (k)}
            <tr class={[k === 0 && a.leader && "ops-lead-bid"]}>
              <td><PersonLink name={b.username} /></td>
              <td class="num">{fmtNum(b.amount)}</td>
              <td class="nowrap faint"><TimeAgo at={b.at} /></td>
            </tr>
          {/each}
        </tbody>
      </table>
      {#if a.latest_bids.length > 3}
        <Btn label={all ? t("Show fewer") : tn(a.latest_bids.length, "Show the latest {n} bid", "Show the latest {n} bids")} kind="sm ghost" onclick={() => (all = !all)} />
      {/if}
    </div>
  {/if}
</ScheduleCard>
