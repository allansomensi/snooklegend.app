<script lang="ts">
  import { Gift, Lock, Package } from "@lucide/svelte";
  import { seg } from "#lib/api.ts";
  import RarityBadge from "#lib/components/items/RarityBadge.svelte";
  import { RARITIES, categoryName, originKind, originText, rarityName } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import type { Collection, UserDetail } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import { playerActions } from "./actions.svelte.ts";

  /** Everything the player has, with how and when they got it. */
  let { d }: { d: UserDetail } = $props();

  const { t, tn, fmtNum, fmtDateOnly } = locale;
  const actions = playerActions();
  const u = $derived(d.user);
  const q = apiQuery<Collection>(() => "/users/" + seg(d.user.username) + "/collection");
  const cat = $derived(param("cat"));
  const rar = $derived(param("rarity"));
  const how = $derived(param("how"));
  const items = $derived([...(q.data?.items ?? [])].sort((a, b) => b.acquired_at - a.acquired_at));
  const cats = $derived([...new Set(items.map((i) => i.category))]);
  const hows = $derived([...new Set(items.map((i) => i.origin.how))]);
  const list = $derived(items.filter((i) => (!cat || i.category === cat) && (!rar || i.rarity === rar) && (!how || i.origin.how === how)));
  const count = (r: string) => items.filter((i) => i.rarity === r).length;
</script>

<Loaded queries={[q]}>
  <div class="stack">
    <div class="kpis cols-4">
      <Kpi label={t("Items")} value={fmtNum(items.length)} sub={tn(items.filter((i) => i.bound).length, "{n} bound to them", "{n} bound to them")} icon={Package}
        tone="info" />
      {#each RARITIES.slice(1) as r (r)}
        <Kpi label={rarityName(r)} value={fmtNum(count(r))} icon={Gift} tone={r === "legendary" ? "warning" : r === "epic" ? "danger" : "info"} />
      {/each}
    </div>
    <Card>
      <CardHead title={t("Collection")} sub={t("Free items and those VIP members use while VIP are not listed")} icon={Package}>
        {#if session.isAdmin && !u.deleted_at}<Btn label={t("Give an item")} kind="sm" icon={Gift} onclick={() => void actions.item(u)} />{/if}
      </CardHead>
      {#if items.length}
        <div class="card-body toolbar-in row">
          <select class="select" aria-label={t("Category")} value={cat} onchange={(e) => void setParams({ cat: e.currentTarget.value })}>
            <option value="">{t("Every category")}</option>
            {#each cats as x (x)}<option value={x}>{categoryName(x)}</option>{/each}
          </select>
          <select class="select" aria-label={t("Rarity")} value={rar} onchange={(e) => void setParams({ rarity: e.currentTarget.value })}>
            <option value="">{t("Any rarity")}</option>
            {#each RARITIES as r (r)}<option value={r}>{rarityName(r)}</option>{/each}
          </select>
          <select class="select" aria-label={t("How they got it")} value={how} onchange={(e) => void setParams({ how: e.currentTarget.value })}>
            <option value="">{t("Any way")}</option>
            {#each hows as h (h)}<option value={h}>{originKind(h)}</option>{/each}
          </select>
        </div>
        <div class="card-body">
          {#if list.length}
            <div class="item-grid">
              {#each list as i (i.code)}
                <div class="item-tile pl-tile r-{i.rarity || 'none'}">
                  <span class="bar" aria-hidden="true"></span>
                  <div class="it-main">
                    <span class="pl-tile-top">
                      <b class="ellipsis r-text r-{i.rarity || ''}" title={i.name || i.code}>{i.name || i.code}</b>
                      {#if i.bound}<Badge icon={Lock} title={t("Can't be given nor put up for auction")}>{t("Bound")}</Badge>{/if}
                    </span>
                    <span class="pl-tile-meta">
                      <RarityBadge rarity={i.rarity} />
                      <span>{categoryName(i.category)}</span>
                      <span class="mono">{i.code}</span>
                    </span>
                    <span class="it-origin">{originText(i.origin)}</span>
                    <span class="pl-tile-date">{i.acquired_at ? fmtDateOnly(i.acquired_at) : t("date not known")}</span>
                  </div>
                </div>
              {/each}
            </div>
          {:else}
            <Empty compact icon={Package} title={t("No item matches")} text={t("Try another category, rarity or way.")} />
          {/if}
        </div>
      {:else}
        <Empty icon={Package} title={t("Nothing in their collection")} text={t("Items bought, won or given show up here with how they got them.")} />
      {/if}
    </Card>
  </div>
</Loaded>
