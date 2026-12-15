<script lang="ts">
  import { Check, Search } from "@lucide/svelte";
  import { categoryName, howName, RARITIES, rarityName, type PickItem } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";

  /**
   * Items to choose from: a search, a category, and a list (one item, or
   * several with `multiple`). The rarity shows as a colour, the price in coins.
   */
  let { items, value, onChange, multiple = false, label, height = 260 }: {
    items: PickItem[];
    value: string | string[];
    onChange: (v: string | string[]) => void;
    multiple?: boolean;
    label: string;
    height?: number;
  } = $props();

  const { t, tf, tn, fmtNum } = locale;
  let q = $state("");
  let cat = $state("");
  let rar = $state("");

  const chosen = $derived(new Set(Array.isArray(value) ? value : value ? [value] : []));
  const cats = $derived([...new Set(items.map((i) => i.category || ""))].filter(Boolean));
  const byCode = $derived(new Map(items.map((i) => [i.code, i])));
  const list = $derived.by(() => {
    const s = q.trim().toLowerCase();
    return items.filter(
      (i) => (!s || i.name.toLowerCase().includes(s) || i.code.toLowerCase().includes(s)) && (!cat || i.category === cat) && (!rar || i.rarity === rar),
    );
  });
  const shown = $derived(list.slice(0, 200));

  function toggle(code: string) {
    if (!multiple) return onChange(code);
    onChange(chosen.has(code) ? [...chosen].filter((c) => c !== code) : [...chosen, code]);
  }
</script>

<div class="picker" role="group" aria-label={label}>
  {#if multiple && chosen.size}
    <div class="item-chips">
      {#each [...chosen] as c (c)}
        {@const i = byCode.get(c)}
        <button type="button" class="item-chip plain picked" onclick={() => toggle(c)} title={t("Remove")}>
          <span class="r-text r-{i?.rarity || ''}">{i?.name || c}</span>
          <span aria-hidden="true">×</span>
        </button>
      {/each}
    </div>
  {/if}
  <div class="picker-tools">
    <span class="picker-search">
      <Search class="icon" aria-hidden="true" />
      <input class="input" type="search" placeholder={t("Item name or code")} aria-label={t("Search items")} bind:value={q} />
    </span>
    <select class="select" aria-label={t("Category")} bind:value={cat}>
      <option value="">{t("Every category")}</option>
      {#each cats as c (c)}<option value={c}>{categoryName(c)}</option>{/each}
    </select>
    <select class="select" aria-label={t("Rarity")} bind:value={rar}>
      <option value="">{t("Any rarity")}</option>
      {#each RARITIES as r (r)}<option value={r}>{rarityName(r)}</option>{/each}
    </select>
  </div>
  <div class="picker-list" role={multiple ? "group" : "radiogroup"} aria-label={label} style:max-height={height + "px"}>
    {#each shown as i (i.code)}
      {@const on = chosen.has(i.code)}
      <button type="button" role={multiple ? "checkbox" : "radio"} aria-checked={on} class={["picker-row", on && "on"]} onclick={() => toggle(i.code)}>
        <span class="tick" aria-hidden="true">{#if on}<Check class="icon" />{/if}</span>
        <span class="rdot r-{i.rarity || 'none'}" aria-hidden="true"></span>
        <span class="grow picker-name">
          <b>{i.name}</b>
          <span class="faint mono">{i.code}</span>
        </span>
        <span class="faint hide-xs">{categoryName(i.category)}</span>
        <span class="num picker-price">{i.price ? fmtNum(i.price) : howName(i.how) || "—"}</span>
      </button>
    {/each}
    {#if !shown.length}<div class="hint picker-empty">{t("No item matches")}</div>{/if}
  </div>
  <div class="hint">
    {list.length > shown.length
      ? tf("The first {n} of {total}: search to narrow.", { n: fmtNum(shown.length), total: fmtNum(list.length) })
      : tn(list.length, "{n} item", "{n} items")}{multiple ? " · " + tn(chosen.size, "{n} chosen", "{n} chosen") : ""}
  </div>
</div>
