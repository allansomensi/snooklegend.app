<script lang="ts">
  import { Coins, CreditCard, Flag, Globe, History, Link2, Pencil, Trophy, UserPlus } from "@lucide/svelte";
  import { auditLabel, auditLook } from "#lib/audit.ts";
  import { gameEnd } from "#lib/games.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import type { TimelineItem as Item } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Country from "#lib/ui/Country.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import { notificationLook } from "./NotificationRow.svelte";
  import ReadState from "./ReadState.svelte";
  import TimelineItem from "./TimelineItem.svelte";

  /** One thing that happened, in words (a notification comes flat). */
  let { it }: { it: Item } = $props();
  const { t, tf, fmtNum, money, countryName } = locale;
  // What an entry of a kind this portal doesn't know yet shows.
  const kind: string = $derived(it.type);
  const at = $derived(it.at);
</script>

{#snippet status(s: number)}
  {#if s === 0}<Badge kind="warning">{t("Open")}</Badge>{:else if s === 1}<Badge kind="success">{t("Action taken")}</Badge>{:else}<Badge>{t("Dismissed")}</Badge>{/if}
{/snippet}

{#snippet delta(n: number)}
  <b class={["delta", n > 0 && "up", n < 0 && "down"]}>{(n > 0 ? "+" : "") + fmtNum(n)}</b>
{/snippet}

{#if it.type === "notification"}
  {@const [icon, tone] = notificationLook(it)}
  <TimelineItem {icon} {tone} {at} text={it.body || it.text} meta={it.from ? tf("by {name}", { name: it.from }) : t("by the game")}>
    {#snippet title()}<span class="row">{tf("Notification: {title}", { title: it.title || it.kind })}<ReadState n={it} /></span>{/snippet}
  </TimelineItem>
{:else if it.type === "staff_action"}
  {@const [tone, icon] = auditLook(it.action)}
  <TimelineItem {icon} {tone} {at} title={auditLabel(it.action)} text={it.details} meta={tf("by {name}", { name: it.staff })} />
{:else if it.type === "match"}
  <TimelineItem icon={Trophy} tone={it.won ? "success" : ""} {at} text={gameEnd(it.reason)}>
    {#snippet title()}
      <span class="row">
        {it.won ? tf("Won against {name}", { name: it.opponent }) : tf("Lost to {name}", { name: it.opponent })}
        <RulesBadge rules={it.rules} />
        {#if it.rated}{@render delta(it.delta)}{:else}<Badge>{t("Casual")}</Badge>{/if}
        {#if it.correspondence}<Badge kind="info">{t("By correspondence")}</Badge>{/if}
      </span>
    {/snippet}
    {#snippet meta()}<a href={"/matches/" + it.match_id}>{tf("Game #{id}, shot by shot", { id: it.match_id })}</a>{/snippet}
  </TimelineItem>
{:else if it.type === "purchase"}
  <TimelineItem icon={Coins} tone={it.coins < 0 ? "warning" : "success"} {at} title={(it.coins > 0 ? "+" : "") + tf("{n} coins", { n: fmtNum(it.coins) })}
    text={it.reason} />
{:else if it.type === "payment"}
  <TimelineItem icon={CreditCard} tone="success" {at}>
    {#snippet title()}
      <span class="row">
        {money(it.amount, it.currency)} · {it.kind === "vip" ? "VIP" : tf("{n} coins", { n: fmtNum(it.coins) })}
        {#if it.refunded}<Badge kind="danger">{t("Refunded")}</Badge>{/if}
        {#if it.test}<Badge kind="warning">{t("Test")}</Badge>{/if}
      </span>
    {/snippet}
  </TimelineItem>
{:else if it.type === "report_sent"}
  <TimelineItem icon={Flag} tone="info" {at} text={it.reason} meta={"#" + it.id}>
    {#snippet title()}<span class="row">{tf("Reported {name}", { name: it.target })}{@render status(it.status)}</span>{/snippet}
  </TimelineItem>
{:else if it.type === "report_received"}
  <TimelineItem icon={Flag} tone="danger" {at} text={it.reason} meta={"#" + it.id}>
    {#snippet title()}<span class="row">{tf("Reported by {name}", { name: it.reporter })}{@render status(it.status)}</span>{/snippet}
  </TimelineItem>
{:else if it.type === "profile_change"}
  <TimelineItem
    icon={it.kind === "country" ? Globe : Pencil}
    tone="info"
    {at}
    title={it.kind === "country"
      ? tf("Profile country: {old} → {new}", { old: countryName(it.old), new: countryName(it.new) })
      : tf("Name: {old} → {new}", { old: it.old, new: it.new })}
    meta={it.by ? tf("by {name}", { name: it.by }) : t("by the player")}
  />
{:else if it.type === "linked_account"}
  <TimelineItem icon={Link2} tone="warning" {at}>
    {#snippet title()}<span class="row">{t("Another account made from the same address")}<PersonLink name={it.username} /></span>{/snippet}
  </TimelineItem>
{:else if it.type === "account"}
  {#snippet country()}<span class="row"><span class="faint">{t("Profile country")}</span><Country code={it.country} /></span>{/snippet}
  <TimelineItem icon={UserPlus} tone="success" {at} title={tf("Account {name} made", { name: it.username })} text={it.country ? country : undefined} />
{:else}
  <TimelineItem icon={History} {at} title={kind} />
{/if}
