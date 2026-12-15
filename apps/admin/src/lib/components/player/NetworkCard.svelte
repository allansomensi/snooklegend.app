<script lang="ts">
  import { Info, Network, Users } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { UserDetail } from "#lib/types.ts";
  import AdminOnly from "#lib/ui/AdminOnly.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import { NETWORK_ID } from "./ip.ts";
  import IpValue from "./IpValue.svelte";

  /** The addresses (IP) the account was made from and is connected from
   * (administrators), and the other accounts made from the same address
   * (every staff member). Only addresses: never a place. */
  let { d }: { d: UserDetail } = $props();

  const SHORT_LIST = 5;

  const { t, tf, fmtNum, ago, fmtDate } = locale;
  let all = $state(false);
  const linked = $derived(d.linked_accounts || []);
  const shown = $derived(all ? linked : linked.slice(0, SHORT_LIST));
  // null: a moderator's (the server leaves them out); undefined: an older server.
  const hidden = $derived(d.addresses === null);
  const a = $derived(d.addresses || null);
  const same = $derived(!!a?.current && a.current === a.register);
</script>

{#snippet title()}<span id={NETWORK_ID + "-title"}>{t("Network")}</span>{/snippet}
{#snippet unknown()}<span class="faint">{t("Not recorded")}</span>{/snippet}

<section class="card" id={NETWORK_ID} aria-labelledby={NETWORK_ID + "-title"}>
  <CardHead {title} icon={Network} sub={hidden ? undefined : t("The addresses (IP) the server keeps for this account")} />
  <div class="pl-net">
    {#if hidden}
      <div class="pl-net-row">
        <span class="pl-net-label">{t("Addresses")}<small>{t("at sign-up and now")}</small></span>
        <span class="pl-net-value"><AdminOnly /></span>
      </div>
    {:else}
      <div class="pl-net-row">
        <span class="pl-net-label">{t("Made from")}<small>{t("when the account was created")}</small></span>
        <span class="pl-net-value">{#if a?.register}<IpValue ip={a.register} />{:else}{@render unknown()}{/if}</span>
      </div>
      <div class="pl-net-row">
        <span class="pl-net-label">{t("Connected from")}<small>{t("right now")}</small></span>
        <span class="pl-net-value">
          {#if a?.current}
            <IpValue ip={a.current} link={!same} />
            {#if same}<span class="faint">{t("the same one it was made from")}</span>{/if}
          {:else if d.user.online && !a}
            {@render unknown()}
          {:else}
            <span class="faint">{t("Not connected")}</span>
          {/if}
        </span>
      </div>
    {/if}
    <div class="pl-net-sub">
      <h4>
        {t("Other accounts made from the same address")}
        <Badge kind={linked.length ? "warning" : ""}>{fmtNum(linked.length)}</Badge>
      </h4>
    </div>
    {#if linked.length}
      <div class="mini-list">
        {#each shown as x (x.id)}
          <div class="mi">
            <span class="mi-main"><PersonLink name={x.username} /></span>
            <span class="mi-side" title={fmtDate(x.created_at)}>{tf("made {when}", { when: ago(x.created_at) })}</span>
          </div>
        {/each}
      </div>
      {#if linked.length > SHORT_LIST}
        <div class="pl-net-more">
          <Btn label={all ? t("Show fewer") : tf("Show all {n} accounts", { n: fmtNum(linked.length) })} kind="sm ghost" onclick={() => (all = !all)} />
        </div>
      {/if}
    {:else}
      <Empty compact icon={Users} title={t("None")} text={t("No other account was made from the address this one was made from.")} />
    {/if}
  </div>
  <div class="pl-net-hint">
    <Info class="icon" aria-hidden="true" />
    <span>{t("An IPv6 address stands for its /64 network.")} {t("No place is ever worked out from an address.")}</span>
  </div>
</section>
