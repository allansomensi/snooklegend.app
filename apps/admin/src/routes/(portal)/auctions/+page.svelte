<script lang="ts">
  import { CalendarClock, CalendarDays, Coins, Gavel, History } from "@lucide/svelte";
  import AuctionCard from "#lib/components/auctions/AuctionCard.svelte";
  import AuctionDialog from "#lib/components/auctions/AuctionDialog.svelte";
  import ItemLabel from "#lib/components/items/ItemLabel.svelte";
  import EmptyCard from "#lib/components/schedule/EmptyCard.svelte";
  import OpsIcon from "#lib/components/schedule/OpsIcon.svelte";
  import { shortDate } from "#lib/components/schedule/schedule.ts";
  import Section from "#lib/components/schedule/Section.svelte";
  import StatusBadge from "#lib/components/schedule/StatusBadge.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import type { Auctions } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** Rare items to the highest bid: auctions open, coming up, and past. */
  const { t, tf, tn, fmtNum, ago } = locale;
  const q = apiQuery<Auctions>(() => "/auctions", () => ({ refetchInterval: 15_000 }));

  const auctions = $derived(q.data?.auctions ?? []);
  const open = $derived(auctions.filter((a) => a.state === "open").sort((a, b) => a.ends_at - b.ends_at));
  const coming = $derived(auctions.filter((a) => a.state === "coming").sort((a, b) => a.starts_at - b.starts_at));
  const past = $derived(auctions.filter((a) => a.state === "ended" || a.state === "cancelled"));
  const held = $derived(open.reduce((s, a) => s + (a.leader ? a.bid : 0), 0));
  const sold = $derived(past.filter((a) => a.state === "ended" && a.leader).reduce((s, a) => s + a.bid, 0));
  const rarity = $derived(new Map((q.data?.items ?? []).map((i) => [i.code, i.rarity])));
  const snipe = $derived(q.data ? tn(Math.round(q.data.limits.snipe_window_secs / 60), "{n} minute", "{n} minutes") : "");

  function schedule() {
    if (q.data) dialogs.open(AuctionDialog, { d: q.data });
  }
</script>

{#snippet scheduleBtn()}
  <Btn label={t("Schedule an auction")} kind="primary" icon={Gavel} onclick={schedule} />
{/snippet}

<Loaded queries={[q]}>
  {#snippet children([d])}
    <div>
      <PageHead title={t("Auctions")} sub={tf("Rare items to the highest bid · a bid in the last {n} adds as much to the end", { n: snipe })}>
        <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
        {#if session.isAdmin}{@render scheduleBtn()}{/if}
      </PageHead>
      {#if !session.isAdmin}
        <div class="ops-lead">
          <AlertBox tone="info" title={t("Only administrators open auctions")} text={t("The coins of the winning bid leave the economy.")} />
        </div>
      {/if}
      <div class="kpis cols-4">
        <Kpi label={t("Open now")} value={fmtNum(open.length)} sub={open[0] ? tf("the next ends {when}", { when: ago(open[0].ends_at) }) : t("none")} icon={Gavel} tone={open.length ? "success" : ""} />
        <Kpi label={t("Coins held in bids")} value={fmtNum(held)} sub={t("given back to whoever is outbid")} icon={Coins} tone={held ? "warning" : ""} />
        <Kpi label={t("Coming up")} value={fmtNum(coming.length)} sub={coming[0] ? tf("the next {when}", { when: ago(coming[0].starts_at) }) : t("nothing scheduled")}
          icon={CalendarDays} tone={coming.length ? "info" : ""} href="/calendar" />
        <Kpi label={t("Won at auction")} value={fmtNum(sold)} sub={t("coins out of the economy (the latest 100)")} icon={Coins} />
      </div>
      <Section title={t("Open now")} count={open.length}>
        {#snippet empty()}
          <EmptyCard icon={Gavel} title={t("No auction is open")} text={t("Players bid on the items put up here, in the game's Auctions.")} />
        {/snippet}
        {#each open as a (a.id)}<AuctionCard {a} now={d.now} rarity={rarity.get(a.code)} />{/each}
      </Section>
      <Section title={t("Coming up")} count={coming.length}>
        {#snippet empty()}
          <EmptyCard icon={CalendarClock} title={t("Nothing scheduled")} text={session.isAdmin ? t("Put a rare item up, now or later: players see it coming.") : null}
            action={session.isAdmin ? scheduleBtn : undefined} />
        {/snippet}
        {#each coming as a (a.id)}<AuctionCard {a} now={d.now} rarity={rarity.get(a.code)} />{/each}
      </Section>
      {#if past.length}
        <Section title={t("Past")} count={past.length} sub={t("The latest 100")}>
          <Card>
            <DataTable headers={[t("Item"), t("Ended"), { label: t("Bids"), cls: "num" }, { label: t("Winning bid"), cls: "num" }, t("Winner"), t("Status")]}>
              {#each past as a (a.id)}
                {@const won = a.state === "ended" && !!a.leader}
                <tr class={[a.state === "cancelled" && "ops-row-off"]}>
                  <td>
                    <span class="ops-past-title">
                      <OpsIcon icon={Gavel} tone={won ? "violet" : ""} size="sm" />
                      <span class="ops-past-text">
                        <ItemLabel code={a.code} name={a.name} rarity={rarity.get(a.code)} />
                      </span>
                    </span>
                  </td>
                  <td class="nowrap"><span title={shortDate(a.cancelled_at || a.ends_at)}><TimeAgo at={a.cancelled_at || a.ends_at} /></span></td>
                  <td class="num">{fmtNum(a.bids)}</td>
                  <td class="num">{#if won}<b>{fmtNum(a.bid)}</b>{:else}<span class="faint">—</span>{/if}</td>
                  <td>{#if won}<PersonLink name={a.leader} />{:else}<span class="faint">{a.state === "ended" ? t("no bid") : "—"}</span>{/if}</td>
                  <td><StatusBadge status={a.state} /></td>
                </tr>
              {/each}
            </DataTable>
          </Card>
        </Section>
      {:else}
        <p class="hint ops-foot-note"><History class="icon" aria-hidden="true" />{t("Auctions that ended or were called off are listed here.")}</p>
      {/if}
    </div>
  {/snippet}
</Loaded>
