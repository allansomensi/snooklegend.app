<script lang="ts" module>
  /** The field at fault (null: the server's answer). */
  type Where = "title" | "percent" | "what" | "when" | null;
</script>

<script lang="ts">
  import { Eye, Percent } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import ItemPicker from "#lib/components/items/ItemPicker.svelte";
  import RangeFields from "#lib/components/schedule/RangeFields.svelte";
  import { minuteNow, quickRanges } from "#lib/components/schedule/schedule.ts";
  import { fromLocalInput, toLocalInput } from "#lib/events.ts";
  import { charCount } from "#lib/format.ts";
  import { categoryName, fromCatalog } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import "#lib/styles/ops.css";
  import { toast } from "#lib/toasts.svelte.ts";
  import type { CatalogItem, Promotion, Promotions } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Modal from "#lib/ui/Modal.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Spinner from "#lib/ui/Spinner.svelte";
  import Covered from "./Covered.svelte";
  import { promotionWhat } from "./promotions.ts";

  /** Schedules a promotion (a sale or a showcase), or changes one (`editing`). */
  let { d, catalog, editing, onClose }: { d: Promotions; catalog: CatalogItem[]; editing?: Promotion | undefined; onClose: () => void } = $props();

  const { t, tf, fmtNum, fmtDate, fmtDuration } = locale;
  const refresh = useRefresh();
  const uid = $props.id();

  // The window starts from the promotion it opened with (or a new one).
  // svelte-ignore state_referenced_locally
  const initial = editing;
  let title = $state(initial?.title || "");
  let kind = $state<Promotion["kind"]>(initial?.kind || "discount");
  let percent = $state(String(initial?.percent || 20));
  let codes = $state<string[]>(initial?.codes || []);
  let cats = $state<string[]>(initial?.categories || []);
  let starts = $state(toLocalInput(initial?.starts_at || minuteNow()));
  let ends = $state(toLocalInput(initial?.ends_at || minuteNow() + 2 * 86400));
  let error = $state<{ text: string; where: Where } | null>(null);
  let sending = $state(false);

  const discount = $derived(kind === "discount");
  // A sale is on items sold for coins; a showcase may show any.
  const items = $derived(catalog.filter((i) => (discount ? !!i.coins : i.how !== "free")).map(fromCatalog));
  const pct = $derived(Number(percent));
  const a = $derived(fromLocalInput(starts));
  const b = $derived(fromLocalInput(ends));
  const n = $derived(charCount(title));

  async function save() {
    if (sending) return;
    let problem: { text: string; where: Where } | null = null;
    if (!title.trim()) problem = { text: t("Give the promotion a title."), where: "title" };
    else if (n > d.limits.max_title) problem = { text: tf("“{field}” is too long.", { field: t("Title") }), where: "title" };
    else if (discount && !(Number.isInteger(pct) && pct >= 1 && pct <= d.limits.max_percent)) problem = { text: tf("A discount is 1% to {n}% off.", { n: d.limits.max_percent }), where: "percent" };
    else if (!codes.length && !cats.length) problem = { text: t("Choose items or categories."), where: "what" };
    else if (!(a && b)) problem = { text: t("Choose when it starts and ends."), where: "when" };
    else if (b <= a) problem = { text: t("The promotion must end after it starts."), where: "when" };
    else if (b - a > d.limits.max_days * 86400) problem = { text: tf("A promotion lasts {n} days at most.", { n: d.limits.max_days }), where: "when" };
    error = problem;
    if (problem) return;
    sending = true;
    try {
      const body = { title: title.trim(), kind, percent: discount ? pct : 0, codes, categories: cats, starts_at: a, ends_at: b };
      await api(editing ? "/promotions/" + seg(editing.id) : "/promotions", { method: "POST", body });
      toast(editing ? t("Promotion changed.") : t("Promotion scheduled."));
      void refresh();
      onClose();
    } catch (e) {
      error = { text: e instanceof Error ? e.message : String(e), where: null };
      sending = false;
    }
  }
</script>

<Modal title={editing ? tf("Change “{name}”", { name: editing.title }) : t("Schedule a promotion")} icon={Percent} wide {onClose}
  text={t("Players see it at once in the shop (and three days before it starts); purchases and presents charge the sale's price.")}>
  <div class="ops-form-part">
    <div class="field">
      <label class="label" for={uid + "-t"}>
        <span>{t("Title")}</span>
        <span class={["counter", n > d.limits.max_title && "over"]}>{fmtNum(n)} / {fmtNum(d.limits.max_title)}</span>
      </label>
      <input id={uid + "-t"} class={["input", error?.where === "title" && "invalid"]} placeholder={t("Weekend sale")} bind:value={title}
        aria-invalid={error?.where === "title" || undefined} />
      <div class="hint">{t("Players see it as written (in one language).")}</div>
    </div>
    <div class="grid-2">
      <div class="field">
        <span class="label">{t("Kind")}</span>
        <Segmented name={t("Kind")} value={kind} onChange={(v) => (kind = v)} options={[["discount", t("Sale")], ["featured", t("Showcase")]]} />
        <div class="hint">{discount ? t("A sale takes a percentage off items sold for coins.") : t("A showcase shows its items first in the shop, highlighted, at their usual price.")}</div>
      </div>
      {#if discount}
        <div class="field">
          <label class="label" for={uid + "-p"}>{t("Percent off")}</label>
          <div class="ops-inline">
            <input id={uid + "-p"} class={["input num w-num", error?.where === "percent" && "invalid"]} type="number" min={1} max={d.limits.max_percent}
              value={percent} oninput={(e) => (percent = e.currentTarget.value)} />
            <div class="chips">
              {#each [10, 20, 30, 50] as x (x)}
                <button type="button" aria-pressed={pct === x} class={["chip", pct === x && "on"]} onclick={() => (percent = String(x))}>{x}%</button>
              {/each}
            </div>
          </div>
          <div class="hint">{tf("1% to {n}%.", { n: d.limits.max_percent })}</div>
        </div>
      {/if}
    </div>
  </div>
  <div class="ops-form-part">
    <div class="ops-form-title">{t("What it covers")}</div>
    <div class="field">
      <span class="label">{t("Whole categories")}</span>
      <div class="chips" role="group" aria-label={t("Whole categories")}>
        {#each d.categories as c (c)}
          {@const on = cats.includes(c)}
          <button type="button" role="checkbox" aria-checked={on} class={["chip", on && "on"]}
            onclick={() => (cats = on ? cats.filter((x) => x !== c) : [...cats, c])}>{categoryName(c)}</button>
        {/each}
      </div>
    </div>
    <div class={["field", error?.where === "what" && "invalid"]}>
      <span class="label">{t("Items")}</span>
      <ItemPicker label={t("Items")} {items} value={codes} onChange={(v) => (codes = Array.isArray(v) ? v : [v])} multiple height={220} />
    </div>
  </div>
  <div class="ops-form-part">
    <RangeFields idPrefix={uid} {starts} {ends} onChange={(x, y) => { starts = x; ends = y; }} presets={quickRanges()} invalid={error?.where === "when"} />
  </div>
  <div class="ops-preview" aria-live="polite">
    <span class="ops-preview-label"><Eye class="icon" aria-hidden="true" />{t("Players see")}</span>
    <span class="ops-preview-title">{title.trim() || t("Weekend sale")} · {promotionWhat({ kind, percent: pct || 0 })}</span>
    {#if codes.length || cats.length}
      <Covered p={{ kind, percent: pct || 0, codes, categories: cats }} {catalog} />
    {:else}
      <span class="faint">{t("Choose items or categories.")}</span>
    {/if}
    {#if a && b && b > a}<span class="muted num">{tf("{from} → {to} ({length})", { from: fmtDate(a), to: fmtDate(b), length: fmtDuration(b - a) })}</span>{/if}
  </div>
  {#if error}<AlertBox tone="danger" title={error.text} />{/if}

  {#snippet footer()}
    <button type="button" class="btn" onclick={onClose}>{t("Cancel")}</button>
    <button type="button" data-primary class="btn primary" disabled={sending} onclick={() => void save()}>
      {#if sending}<Spinner />{/if}
      {editing ? t("Save") : t("Schedule")}
    </button>
  {/snippet}
</Modal>
