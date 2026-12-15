<script lang="ts">
  import { Coins, Gift, ListChecks, Package, Star, Users } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import ItemLabel from "#lib/components/items/ItemLabel.svelte";
  import ItemPicker from "#lib/components/items/ItemPicker.svelte";
  import RarityBadge from "#lib/components/items/RarityBadge.svelte";
  import NotificationPreview from "#lib/components/NotificationPreview.svelte";
  import { GIVABLE, previewCall } from "#lib/components/player/actions.svelte.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { charCount, oneLine } from "#lib/format.ts";
  import { splitNames } from "#lib/inbox.ts";
  import { fromCatalog } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";
  import type { BatchResult, CatalogItem, Preview } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Spinner from "#lib/ui/Spinner.svelte";
  import GiftOutcome from "./GiftOutcome.svelte";
  import GiftStep from "./GiftStep.svelte";

  /** The present and who gets it, a summary beside it; a check (a dry run,
   * with what the players will read), then the present given. */
  let { catalog }: { catalog: CatalogItem[] } = $props();

  const MAX_PLAYERS = 500;
  /** The list's placeholder: the ways to write it. */
  const EXAMPLE = "ana, bob\n@caio\ndani";

  interface Terms {
    usernames: string[];
    coins: number;
    item: string;
    vip_days: number;
    reason: string;
    message: string;
  }

  /** What is wrong with the form, and the field it is about (null: no field). */
  interface Problem {
    text: string;
    where: string | null;
  }

  const { t, tf, tn, fmtNum } = locale;
  const uid = $props.id();
  let names = $state("");
  let coins = $state("");
  let withItem = $state(false);
  let item = $state("");
  let vip = $state("0");
  let reason = $state("");
  let message = $state("");
  let error = $state<Problem | null>(null);
  let busy = $state<"check" | "give" | null>(null);
  let checked = $state.raw<{ key: string; result: BatchResult; preview: Preview | null } | null>(null);
  let given = $state.raw<BatchResult | null>(null);

  const items = $derived(catalog.filter(GIVABLE).map(fromCatalog));
  const chosen = $derived(catalog.find((i) => i.code === item));
  const split = $derived(splitNames(names));
  const list = $derived(split.names);
  const terms: Terms = $derived({
    usernames: list, coins: Number(coins) || 0, item: withItem ? item : "", vip_days: Number(vip) || 0, reason: oneLine(reason).trim(), message: message.trim(),
  });
  const key = $derived(JSON.stringify(terms));
  const ready = $derived(!!checked && checked.key === key);
  const what = $derived(
    [
      terms.coins ? tf("{n} coins", { n: fmtNum(terms.coins) }) : null,
      terms.item ? chosen?.name || terms.item : null,
      terms.vip_days ? tn(terms.vip_days, "{n} day of VIP", "{n} days of VIP") : null,
    ].filter(Boolean).join(" + "),
  );

  function problem(): Problem | null {
    if (!list.length) return { text: t("List the players."), where: "names" };
    if (list.length > MAX_PLAYERS) return { text: t("500 players at most at a time."), where: "names" };
    if (coins.trim() && (!/^\d+$/.test(coins.trim()) || terms.coins > 1000000)) return { text: t("Give 0 to 1,000,000 coins."), where: "coins" };
    if (withItem && !item) return { text: t("Choose the item."), where: "item" };
    if (!terms.coins && !terms.item && !terms.vip_days) return { text: t("Give coins, an item or days of VIP."), where: "what" };
    if (!terms.reason) return { text: t("Give a reason."), where: "reason" };
    if (charCount(terms.reason) > 300) return { text: tf("“{field}” is too long.", { field: t("Reason") }), where: "reason" };
    if (charCount(terms.message) > 1000) return { text: tf("“{field}” is too long.", { field: t("Message to the players") }), where: "message" };
    return null;
  }

  async function check() {
    const p = problem();
    error = p;
    given = null;
    if (p) return;
    // The form as it is now: a change while the check runs asks for another.
    const sent = terms;
    const sentKey = key;
    busy = "check";
    try {
      const [result, preview] = await Promise.all([
        api<BatchResult>("/gifts/batch", { method: "POST", body: { ...sent, dry_run: true } }),
        previewCall("/gifts/batch", sent),
      ]);
      checked = { key: sentKey, result, preview };
    } catch (e) {
      error = { text: e instanceof Error ? e.message : String(e), where: null };
    }
    busy = null;
  }

  async function give() {
    if (!checked || !ready) return;
    const sent = terms;
    const n = checked.result.players || 0;
    const ok = await dialogs.confirm({
      title: tn(n, "Give the present to {n} player?", "Give the presents to {n} players?"),
      text: tf("{what}, for “{reason}”. Each is told in their inbox; it can't be undone from here.", { what, reason: sent.reason }),
      confirm: t("Give"),
      tone: "warning",
      icon: Gift,
    });
    if (!ok) return;
    busy = "give";
    error = null;
    try {
      given = await api<BatchResult>("/gifts/batch", { method: "POST", body: { ...sent, dry_run: false } });
      checked = null;
    } catch (e) {
      error = { text: e instanceof Error ? e.message : String(e), where: null };
    }
    busy = null;
  }

  const bad = (where: string) => error?.where === where;
</script>

<div class="grid-aside">
  <Card>
    <CardHead title={t("The present")} sub={t("Check first: nothing is given until you confirm")} icon={Gift} />
    <div class="ops-steps-form">
      <GiftStep n={1} title={t("Players")} sub={t("Who gets it")}>
        <div class="field">
          <label class="label" for="{uid}-names">
            <span>{t("Usernames")}</span>
            <span class={["counter", list.length > MAX_PLAYERS && "over"]}>{fmtNum(list.length)} / {fmtNum(MAX_PLAYERS)}</span>
          </label>
          <textarea id="{uid}-names" class={["textarea mono", bad("names") && "invalid"]} rows={5} bind:value={names}
            placeholder={EXAMPLE} spellcheck={false} aria-invalid={bad("names") || undefined}></textarea>
          <div class="hint">
            {t("Paste the usernames: commas, spaces or one a line; a leading @ is fine.")}
            {#if split.repeated.length}{tn(split.repeated.length, "{n} name given twice is counted once.", "{n} names given twice are counted once.")}{/if}
          </div>
        </div>
      </GiftStep>
      <GiftStep n={2} title={t("What they get")} sub={t("Coins, days of VIP, an item: one or more")}>
        <div class="grid-2">
          <div class="field">
            <label class="label" for="{uid}-coins"><span>{t("Coins")}</span><span class="faint">{t("optional")}</span></label>
            <input id="{uid}-coins" class={["input num", (bad("coins") || bad("what")) && "invalid"]} type="number" min={0} max={1000000} step={100} placeholder="0"
              value={coins} oninput={(e) => (coins = e.currentTarget.value)} />
          </div>
          <div class="field">
            <span class="label">{t("Days of VIP")}</span>
            <Segmented name={t("Days of VIP")} value={vip} onChange={(v) => (vip = v)} options={[["0", t("None")], ["7", "7"], ["30", "30"], ["90", "90"], ["365", "365"]]} />
          </div>
        </div>
        <div class="field">
          <label class="check">
            <input type="checkbox" bind:checked={withItem} />
            {t("An item too")}
          </label>
          {#if withItem}
            <div class={["stack tight", bad("item") && "field invalid"]}>
              <ItemPicker label={t("Item")} {items} value={item} onChange={(v) => (item = String(v))} height={220} />
              <div class="hint">{t("Who has it already gets the rest of the present. Items only won (event prizes) can be given too.")}</div>
            </div>
          {/if}
        </div>
      </GiftStep>
      <GiftStep n={3} title={t("Reason and message")} sub={t("Kept in the audit log; the players read the message")}>
        <div class="field">
          <label class="label" for="{uid}-reason"><span>{t("Reason (the audit log; under the item in their collection)")}</span></label>
          <input id="{uid}-reason" class={["input", bad("reason") && "invalid"]} maxlength={600} placeholder={t("Winter Cup finalists")} bind:value={reason}
            aria-invalid={bad("reason") || undefined} />
        </div>
        <div class="field">
          <label class="label" for="{uid}-msg">
            <span>{t("Message to the players")}<span class="faint">&nbsp;· {t("optional")}</span></span>
            <span class={["counter", charCount(message) > 1000 && "over"]}>{fmtNum(charCount(message))} / 1000</span>
          </label>
          <textarea id="{uid}-msg" class={["textarea", bad("message") && "invalid"]} rows={3} placeholder={t("Thanks for playing!")} bind:value={message}></textarea>
        </div>
      </GiftStep>
      {#if error}<div class="ops-step-error"><AlertBox tone="danger" title={error.text} /></div>{/if}
    </div>
    <div class="card-foot ops-gift-foot">
      {#if checked && !ready}
        <span class="hint">{t("You changed something: check again.")}</span>
      {:else}
        <span class="hint">{t("Nothing is given by the check.")}</span>
      {/if}
      <div class="ops-card-actions">
        <Btn label={t("Check (nothing is given)")} kind={ready ? "" : "primary"} icon={ListChecks} busy={busy === "check"} onclick={() => void check()} />
        <Btn label={ready && checked ? tn(checked.result.players || 0, "Give to {n} player", "Give to {n} players") : t("Give")} kind="primary" icon={Gift}
          disabled={!ready || !checked?.result.players} busy={busy === "give"} onclick={() => void give()} />
      </div>
    </div>
  </Card>
  <div class="stack">
    <Card>
      <CardHead title={t("Summary")} sub={given ? t("Given") : ready ? t("Checked: ready to give") : t("As written so far")} />
      <div class="card-body">
        <dl class="ops-summary">
          <dt><Users class="icon" aria-hidden="true" />{t("Players")}</dt>
          <dd class="num">{#if list.length}{fmtNum(list.length)}{:else}<span class="faint">—</span>{/if}</dd>
          <dt><Coins class="icon" aria-hidden="true" />{t("Coins")}</dt>
          <dd class="num">{#if terms.coins}{fmtNum(terms.coins)}{:else}<span class="faint">—</span>{/if}</dd>
          <dt><Star class="icon" aria-hidden="true" />{t("Days of VIP")}</dt>
          <dd class="num">{#if terms.vip_days}{fmtNum(terms.vip_days)}{:else}<span class="faint">—</span>{/if}</dd>
          <dt><Package class="icon" aria-hidden="true" />{t("Item")}</dt>
          <dd>
            {#if chosen && withItem}
              <span class="ops-auction-title">
                <ItemLabel code={chosen.code} name={chosen.name} rarity={chosen.rarity} showCode={false} />
                <RarityBadge rarity={chosen.rarity} short />
                {#if chosen.how === "earned"}<Badge kind="danger">{t("Only won")}</Badge>{/if}
              </span>
            {:else}
              <span class="faint">—</span>
            {/if}
          </dd>
        </dl>
        {#if terms.reason}<div class="ops-summary-reason"><span class="faint">{t("Reason")}</span> {terms.reason}</div>{/if}
      </div>
    </Card>
    {#if busy === "check"}<Card><div class="card-body row muted"><Spinner />{t("Checking…")}</div></Card>{/if}
    {#if given}
      <GiftOutcome r={given} done />
    {:else if checked}
      <GiftOutcome r={checked.result} />
      {#if checked.preview}<NotificationPreview preview={checked.preview} />{/if}
    {:else}
      <Card>
        <CardHead title={t("Before giving")} />
        <div class="card-body">
          <ol class="ops-howto">
            <li>{t("The check lists the names nobody has and who has the item already, and shows what the players will read.")}</li>
            <li>{t("Each player gets the present in their inbox (“Equip now” for an item); the audit log keeps one entry per player and a summary.")}</li>
          </ol>
        </div>
      </Card>
    {/if}
  </div>
</div>
