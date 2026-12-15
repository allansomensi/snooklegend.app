<script lang="ts">
  import { Coins, CreditCard, FlaskConical, Lock, Star } from "@lucide/svelte";
  import { playerActions } from "#lib/components/player/actions.svelte.ts";
  import { shortDate } from "#lib/components/schedule/schedule.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import type { Economy } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";

  /** The latest payments, all or the real or test ones; administrators
   * mark one as a test (out of the revenue) or as real. */
  let { e, tests }: { e: Economy; tests: number } = $props();

  type Show = "all" | "real" | "test";

  const { t, tn, fmtNum, fmtDate, money } = locale;
  const actions = playerActions();
  let show = $state<Show>("all");
  const list = $derived(e.payments.filter((p) => (show === "all" ? true : show === "test" ? p.test : !p.test)));
  const options: [Show, string, number][] = $derived([
    ["all", t("All payments"), e.payments.length],
    ["real", t("Real"), e.payments.length - tests],
    ["test", t("Test"), tests],
  ]);
</script>

{#if e.private_hidden}
  <Card><Empty icon={Lock} title={t("Visible to administrators only")} text={t("Payments hold players' money.")} /></Card>
{:else}
  <div class="stack">
    <div class="toolbar ops-toolbar">
      <Segmented name={t("Show")} value={show} onChange={(v) => (show = v)} {options} />
      <span class="hint">{t("Test payments don't count as revenue; refunded ones are marked.")}</span>
    </div>
    <Card>
      {#if list.length}
        <DataTable lead={2} headers={[t("When"), t("Player"), t("What"), { label: t("Coins"), cls: "num" }, { label: t("Amount"), cls: "num" }, t("Status"), ""]}>
          {#each list as p (p.id)}
            <tr class={p.test ? "ops-test-row" : p.refunded ? "ops-row-refunded" : ""}>
              <td class="nowrap"><span class="num" title={fmtDate(p.at)}>{shortDate(p.at)}</span></td>
              <td><PersonLink name={p.payer} /></td>
              <td>{#if p.kind === "vip"}<Badge kind="warning" icon={Star}>VIP</Badge>{:else}<Badge kind="accent" icon={Coins}>{t("Coins")}</Badge>{/if}</td>
              <td class="num">{#if p.coins}{fmtNum(p.coins)}{:else}<span class="faint">—</span>{/if}</td>
              <td class="num"><span class="ops-amount">{money(p.amount, p.currency)}</span></td>
              <td>
                <span class="badges">
                  {#if p.refunded}<Badge kind="danger">{t("Refunded")}</Badge>{:else}<Badge kind="success">{t("Paid")}</Badge>{/if}
                  {#if p.test}<Badge kind="warning" icon={FlaskConical}>{t("Test")}</Badge>{/if}
                </span>
              </td>
              <td class="actions-cell">
                {#if session.isAdmin}
                  <Btn label={p.test ? t("Mark as real") : t("Mark as test")} kind="sm ghost" icon={FlaskConical} onclick={() => void actions.markPayment(p)} />
                {/if}
              </td>
            </tr>
          {/each}
        </DataTable>
        <div class="pager"><span>{tn(list.length, "{n} payment", "{n} payments")}</span><span class="faint">{t("The latest payments")}</span></div>
      {:else}
        <Empty icon={CreditCard} title={e.payments.length ? t("No payment matches") : t("No payments yet")}
          text={e.payments.length ? null : t("Card payments and VIP subscriptions show here as they come.")} compact />
      {/if}
    </Card>
  </div>
{/if}
