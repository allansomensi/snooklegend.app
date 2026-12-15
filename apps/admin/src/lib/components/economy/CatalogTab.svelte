<script lang="ts">
  import { Coins, Search } from "@lucide/svelte";
  import RarityBadge from "#lib/components/items/RarityBadge.svelte";
  import { categoryName, HOW } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";
  import type { CatalogItem } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";

  /** The shop's catalogue: searched by name or code, by category and by
   * how an item is had, a page at a time. */
  let { catalog }: { catalog: CatalogItem[] } = $props();

  const PAGE = 40;

  const { t, tf, fmtNum } = locale;
  let q = $state("");
  let cat = $state("");
  let how = $state("");
  let shown = $state(PAGE);
  const cats = $derived([...new Set(catalog.map((i) => i.category))]);
  const all = $derived.by(() => {
    const s = q.trim().toLowerCase();
    return catalog.filter((i) => (!s || i.name.toLowerCase().includes(s) || i.code.includes(s)) && (!cat || i.category === cat) && (!how || i.how === how));
  });
  const items = $derived(all.slice(0, shown));

  /** How an item is had: its words and its badge's tone (an unknown way as it is). */
  function howLook(way: string): [string, string] {
    const look = Object.hasOwn(HOW, way) ? HOW[way] : undefined;
    return look ? [t(look[0]), look[1]] : [way, ""];
  }
</script>

<div class="stack">
  <!-- A search or a filter changed: back to the first page. -->
  <div class="toolbar ops-toolbar">
    <span class="ops-search">
      <Search class="icon" aria-hidden="true" />
      <input class="input" type="search" placeholder={t("Item name or code")} aria-label={t("Search items")} bind:value={q} oninput={() => (shown = PAGE)} />
    </span>
    <select class="select" aria-label={t("Category")} bind:value={cat} onchange={() => (shown = PAGE)}>
      <option value="">{t("Every category")}</option>
      {#each cats as c (c)}<option value={c}>{categoryName(c)}</option>{/each}
    </select>
    <select class="select" aria-label={t("How it is had")} bind:value={how} onchange={() => (shown = PAGE)}>
      <option value="">{t("Any way")}</option>
      {#each Object.entries(HOW) as [v, [label]] (v)}<option value={v}>{t(label)}</option>{/each}
    </select>
    <span class="hint ops-toolbar-end">{tf("{n} of {total}", { n: fmtNum(all.length), total: fmtNum(catalog.length) })}</span>
  </div>
  <Card>
    {#if items.length}
      <DataTable headers={[t("Item"), t("Category"), t("Rarity"), t("How it is had"), { label: t("Price"), cls: "num" }]}>
        {#each items as i (i.code)}
          {@const [label, tone] = howLook(i.how)}
          <tr>
            <td>
              <span class="ops-cat-item">
                <span class="rdot r-{i.rarity || 'none'}" aria-hidden="true"></span>
                <span class="ops-past-text">
                  <b>{i.name}</b>
                  <span class="faint mono">{i.code}</span>
                </span>
              </span>
            </td>
            <td>{categoryName(i.category)}</td>
            <td>{#if i.rarity}<RarityBadge rarity={i.rarity} />{:else}<span class="faint">—</span>{/if}</td>
            <td>
              <span class="badges">
                <Badge kind={tone}>{label}</Badge>
                {#if i.achievement}<span class="faint mono">{i.achievement}</span>{/if}
              </span>
            </td>
            <td class="num">
              {#if i.coins}<span class="ops-price"><Coins class="icon" aria-hidden="true" />{fmtNum(i.coins)}</span>{:else}<span class="faint">—</span>{/if}
            </td>
          </tr>
        {/each}
      </DataTable>
      {#if all.length > items.length}
        <div class="pager">
          <span>{tf("{from}–{to} of {total}", { from: 1, to: fmtNum(items.length), total: fmtNum(all.length) })}</span>
          <Btn label={tf("Show all {n}", { n: fmtNum(all.length) })} kind="sm" onclick={() => (shown = Infinity)} />
        </div>
      {/if}
    {:else}
      <Empty icon={Search} title={t("No item matches")} text={t("Try another name, category or way.")} compact />
    {/if}
  </Card>
</div>
