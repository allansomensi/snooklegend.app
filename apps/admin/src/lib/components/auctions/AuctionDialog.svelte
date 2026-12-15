<script lang="ts" module>
  /** The field at fault (null: the server's answer). */
  type Where = "item" | "when" | "bids" | null;
</script>

<script lang="ts">
  import { Eye, Gavel } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import ItemLabel from "#lib/components/items/ItemLabel.svelte";
  import ItemPicker from "#lib/components/items/ItemPicker.svelte";
  import RarityBadge from "#lib/components/items/RarityBadge.svelte";
  import RangeFields from "#lib/components/schedule/RangeFields.svelte";
  import { minuteNow, type QuickPick } from "#lib/components/schedule/schedule.ts";
  import { fromLocalInput, toLocalInput } from "#lib/events.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import "#lib/styles/ops.css";
  import { toast } from "#lib/toasts.svelte.ts";
  import type { Auctions } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Modal from "#lib/ui/Modal.svelte";
  import Spinner from "#lib/ui/Spinner.svelte";

  /** Puts an item up for auction, now or later. */
  let { d, onClose }: { d: Auctions; onClose: () => void } = $props();

  const { t, tf, tn, fmtNum, fmtDate } = locale;
  const refresh = useRefresh();
  const uid = $props.id();

  let code = $state("");
  let starts = $state(toLocalInput(minuteNow()));
  let ends = $state(toLocalInput(minuteNow() + 3 * 86400));
  let minBid = $state("");
  let inc = $state("100");
  let error = $state<{ text: string; where: Where } | null>(null);
  let sending = $state(false);

  const item = $derived(d.items.find((i) => i.code === code));
  const a = $derived(fromLocalInput(starts));
  const b = $derived(fromLocalInput(ends));
  const badBids = $derived(error?.where === "bids");
  const presets = $derived([1, 3, 7].map((n): QuickPick => [tn(n, "From now, {n} day", "From now, {n} days"), () => [minuteNow(), minuteNow() + n * 86400]]));

  function pick(c: string) {
    code = c;
    const i = d.items.find((x) => x.code === c);
    // A start at half the shop's price, when it has one.
    if (!minBid && i?.price) minBid = String(Math.max(1, Math.round(i.price / 2 / 100) * 100));
  }

  async function save() {
    if (sending) return;
    const mb = Number(minBid);
    const mi = Number(inc);
    let problem: { text: string; where: Where } | null = null;
    if (!code) problem = { text: t("Choose the item."), where: "item" };
    else if (!(a && b)) problem = { text: t("Choose when it starts and ends."), where: "when" };
    else if (b <= Math.max(a, Date.now() / 1000) + 60) problem = { text: t("The auction must end after it starts."), where: "when" };
    else if (b - a > d.limits.max_days * 86400) problem = { text: tf("An auction lasts {n} days at most.", { n: d.limits.max_days }), where: "when" };
    else if (!(Number.isInteger(mb) && mb >= 1 && mb <= d.limits.max_bid) || !(Number.isInteger(mi) && mi >= 1 && mi <= d.limits.max_bid)) {
      problem = { text: t("The least bid and raise are 1 coin or more."), where: "bids" };
    }
    error = problem;
    if (problem) return;
    sending = true;
    try {
      await api("/auctions", { method: "POST", body: { code, starts_at: a, ends_at: b, min_bid: mb, min_increment: mi } });
      toast(t("Auction opened."));
      void refresh();
      onClose();
    } catch (e) {
      error = { text: e instanceof Error ? e.message : String(e), where: null };
      sending = false;
    }
  }
</script>

<Modal title={t("Schedule an auction")} icon={Gavel} wide {onClose}
  text={t("Items sold for coins or only won. A bid holds the bidder's coins; whoever is outbid gets them back at once; the winner gets the item for good.")}>
  <div class="ops-form-part">
    <div class={["field", error?.where === "item" && "invalid"]}>
      <span class="label">{t("Item")}</span>
      <ItemPicker label={t("Item")} items={d.items.map((i) => ({ code: i.code, name: i.name, rarity: i.rarity, price: i.price }))} value={code} onChange={(v) => pick(String(v))} height={220} />
    </div>
  </div>
  <div class="ops-form-part">
    <RangeFields idPrefix={uid} {starts} {ends} onChange={(x, y) => { starts = x; ends = y; }} {presets} invalid={error?.where === "when"} />
  </div>
  <div class="ops-form-part">
    <div class="grid-2">
      <div class="field">
        <label class="label" for={uid + "-min"}>{t("Least bid (coins)")}</label>
        <input id={uid + "-min"} class={["input num", badBids && "invalid"]} type="number" min={1} max={d.limits.max_bid} step={100} value={minBid} oninput={(e) => (minBid = e.currentTarget.value)} />
        <div class="hint">{item?.price ? tf("The shop sells it for {n} coins.", { n: fmtNum(item.price) }) : t("The first bid is at least this.")}</div>
      </div>
      <div class="field">
        <label class="label" for={uid + "-inc"}>{t("Least raise (coins)")}</label>
        <input id={uid + "-inc"} class={["input num", badBids && "invalid"]} type="number" min={1} max={d.limits.max_bid} step={50} value={inc} oninput={(e) => (inc = e.currentTarget.value)} />
        <div class="hint">{t("Each bid tops the leading one by at least this.")}</div>
      </div>
    </div>
    <div class="hint">{tf("Up to {n} days. A bid in the last {m} minutes moves the end {m} minutes later.", { n: d.limits.max_days, m: Math.round(d.limits.snipe_window_secs / 60) })}</div>
  </div>
  <div class="ops-preview" aria-live="polite">
    <span class="ops-preview-label"><Eye class="icon" aria-hidden="true" />{t("Players see")}</span>
    {#if item}
      <span class="ops-preview-title ops-auction-title"><ItemLabel code={item.code} name={item.name} rarity={item.rarity} showCode={false} /><RarityBadge rarity={item.rarity} /></span>
    {:else}
      <span class="faint">{t("Choose the item.")}</span>
    {/if}
    <div class="ops-preview-lines">
      {#if Number(minBid) > 0}<span>{tf("Bids from {n} coins, raises of {m}", { n: fmtNum(Number(minBid)), m: fmtNum(Number(inc) || 0) })}</span>{/if}
      {#if a && b && b > a}<span class="num">{tf("{from} → {to}", { from: fmtDate(a), to: fmtDate(b) })}</span>{/if}
    </div>
  </div>
  {#if error}<AlertBox tone="danger" title={error.text} />{/if}

  {#snippet footer()}
    <button type="button" class="btn" onclick={onClose}>{t("Cancel")}</button>
    <button type="button" data-primary class="btn primary" disabled={sending} onclick={() => void save()}>
      {#if sending}<Spinner />{:else}<Gavel class="icon" aria-hidden="true" />{/if}
      {t("Open the auction")}
    </button>
  {/snippet}
</Modal>
