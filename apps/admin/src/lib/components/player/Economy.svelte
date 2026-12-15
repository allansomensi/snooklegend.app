<script lang="ts" module>
  import { msg } from "#lib/i18n/index.ts";
  import { CATEGORY } from "#lib/items.ts";

  /** Item codes by their kind (the code's first word: cloth_green is a
   * cloth), the shop's order first, anything else last. */
  function groupItems(codes: string[]): [string, string[]][] {
    const order = Object.keys(CATEGORY);
    const kindOf = (code: string) => {
      const head = code.split("_")[0] ?? "";
      return order.includes(head) ? head : "other";
    };
    return [...order, "other"].map((kind): [string, string[]] => [kind, codes.filter((c) => kindOf(c) === kind)]).filter(([, list]) => list.length > 0);
  }

  /** A Microsoft Store purchase's state: its words and tone. */
  const STATES: Record<string, [string, string]> = {
    done: [msg("Done"), "success"], pending: [msg("Pending"), "warning"], stuck: [msg("Stuck"), "danger"], failed: [msg("Failed"), "danger"],
  };
</script>

<script lang="ts">
  import { Coins, CreditCard, Gift, History, Lock, Package, RefreshCw, ShoppingBag, Star, X } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import { nowSecs } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { MsStorePurchase, UserDetail } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import { playerActions } from "./actions.svelte.ts";

  /** The player's wallet: coins, VIP, the items they own, their payments,
   * their Microsoft Store purchases and the latest coins moved. */
  let { d }: { d: UserDetail } = $props();

  const { t, tf, fmtNum, fmtDate, fmtDateOnly, ago, money } = locale;
  const actions = playerActions();
  const refresh = useRefresh();
  const admin = $derived(session.isAdmin);
  const u = $derived(d.user);
  const w = $derived(d.wallet);
  const vip = $derived(w.vip_until > nowSecs());
  const owned = $derived(w.owned || []);
  const msstore = $derived(d.msstore || []);
  const stateOf = (s: string): [string, string] => {
    const x = Object.hasOwn(STATES, s) ? STATES[s] : undefined;
    return x ? [t(x[0]), x[1]] : [s, "danger"];
  };

  async function retry(r: MsStorePurchase) {
    if (await attempt(() => api("/msstore/" + seg(r.tracking_id) + "/retry", { method: "POST" }), t("Sent to Microsoft again."))) void refresh();
  }
</script>

<div class="stack">
  <div class="kpis cols-4">
    <Kpi label={t("Coins")} value={fmtNum(w.coins)} icon={Coins} tone="accent" />
    <Kpi
      label="VIP"
      value={vip ? t("Yes") : t("No")}
      sub={vip ? tf("until {when}", { when: fmtDateOnly(w.vip_until) }) : w.vip_until ? tf("ended {when}", { when: ago(w.vip_until) }) : undefined}
      icon={Star}
      tone={vip ? "success" : ""}
    />
    <Kpi label={t("Items")} value={fmtNum(owned.length)} icon={Package} />
    <Kpi
      label={t("Payments")}
      value={d.private_hidden ? "—" : fmtNum(d.payments.length)}
      sub={d.private_hidden ? t("Visible to administrators only") : undefined}
      icon={CreditCard}
    />
  </div>
  <Card>
    <CardHead title={t("Items owned")} sub={owned.length ? t("By kind; the full list, with how they got each one, is on the Collection tab") : undefined} icon={Package}>
      {#if admin}
        <Btn label={t("Coins")} kind="sm" icon={Coins} onclick={() => actions.coins(u)} />
        <Btn label={t("Item")} kind="sm" icon={Gift} onclick={() => void actions.item(u)} />
        <Btn label="VIP" kind="sm" icon={Star} onclick={() => actions.vip(u)} />
      {/if}
    </CardHead>
    <div class="card-body">
      {#if owned.length}
        <div class="pl-groups">
          {#each groupItems(owned) as [kind, codes] (kind)}
            <div class="pl-group">
              <span class="pl-group-name">
                {Object.hasOwn(CATEGORY, kind) ? t(CATEGORY[kind]) : t("Other")}
                <small>{fmtNum(codes.length)}</small>
              </span>
              <ul class="item-chips">
                {#each codes as code (code)}
                  <li class={["item-chip", !admin && "plain"]}>
                    <span class="mono">{code}</span>
                    {#if admin}
                      <Btn label={tf("Take {item} back from {name}?", { item: code, name: u.username })} kind="sm ghost" icon={X} iconOnly
                        onclick={() => actions.revoke(u, code)} />
                    {/if}
                  </li>
                {/each}
              </ul>
            </div>
          {/each}
        </div>
      {:else}
        <Empty compact icon={Package} title={t("No items.")} />
      {/if}
    </div>
  </Card>
  <Card>
    <CardHead title={t("Payments")} icon={CreditCard} />
    {#if d.private_hidden}
      <Empty compact icon={Lock} title={t("Visible to administrators only")} />
    {:else if d.payments.length}
      <DataTable
        lead={2}
        headers={[t("When"), t("What"), { label: t("Coins"), cls: "num" }, { label: t("Amount"), cls: "num" }, t("Status"), t("Payment"), ""]}
      >
        {#each d.payments as p (p.id)}
          <tr class={{ dim: p.test || p.refunded }}>
            <td class="nowrap">{fmtDate(p.at)}</td>
            <td>{p.kind === "vip" ? "VIP" : t("Coins")}</td>
            <td class="num">{fmtNum(p.coins)}</td>
            <td class="num">{money(p.amount, p.currency)}</td>
            <td>
              <span class="badges">
                {#if p.refunded}<Badge kind="danger">{t("Refunded")}</Badge>{:else}<Badge kind="success">{t("Paid")}</Badge>{/if}
                {#if p.test}<Badge kind="warning">{t("Test")}</Badge>{/if}
              </span>
            </td>
            <td class="mono faint">{p.id}</td>
            <td class="actions-cell">
              {#if admin}<Btn label={p.test ? t("Mark as real") : t("Mark as test")} kind="sm ghost" onclick={() => void actions.markPayment(p)} />{/if}
            </td>
          </tr>
        {/each}
      </DataTable>
    {:else}
      <Empty compact icon={CreditCard} title={t("No payments")} />
    {/if}
  </Card>
  {#if msstore.length}
    <Card>
      <CardHead title={t("Microsoft Store purchases")} icon={ShoppingBag} />
      <DataTable
        lead={2}
        headers={[t("Found"), t("Pack"), { label: t("Coins"), cls: "num" }, t("State"), { label: t("Tries"), cls: "num" }, t("Last error"), t("Orders"), ""]}
      >
        {#each msstore as r (r.tracking_id)}
          {@const [label, tone] = stateOf(r.state)}
          <tr>
            <td class="nowrap">{fmtDate(r.created_at)}</td>
            <td>{r.pack}</td>
            <td class="num">{fmtNum(r.coins)}</td>
            <td><Badge kind={tone}>{label}</Badge></td>
            <td class="num">{fmtNum(r.attempts)}</td>
            <td class="wrap faint">{r.last_error || ""}</td>
            <td class="mono faint">{r.order_ids || ""}</td>
            <td class="actions-cell">
              {#if r.state === "stuck" && admin}<Btn label={t("Send again")} kind="sm" icon={RefreshCw} onclick={() => void retry(r)} />{/if}
            </td>
          </tr>
        {/each}
      </DataTable>
    </Card>
  {/if}
  <Card>
    <CardHead title={t("Coin history")} sub={t("The latest 50 changes")} icon={History} />
    {#if d.ledger.length}
      <DataTable headers={[t("When"), { label: t("Coins"), cls: "num" }, t("Why")]}>
        {#each d.ledger as l, k (k)}
          <tr>
            <td class="nowrap">{fmtDate(l.at)}</td>
            <td class="num"><b class={["delta", l.delta > 0 && "up", l.delta < 0 && "down"]}>{(l.delta > 0 ? "+" : "") + fmtNum(l.delta)}</b></td>
            <td class="wrap">{l.reason}</td>
          </tr>
        {/each}
      </DataTable>
    {:else}
      <Empty compact icon={Coins} title={t("No coins moved yet")} />
    {/if}
  </Card>
</div>
