<script lang="ts">
  import { Info, MonitorSmartphone } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { channelHint, channelName, platformIcon, platformName } from "#lib/platform.ts";
  import type { ClientUse } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";

  /** Every platform and way of installing the account has signed in with
   * (the latest first, and marked): the version and the processor it had
   * the last time, when it first and last signed in, and how many times. */
  let { clients, online }: { clients: ClientUse[]; online: boolean } = $props();
  const { t, tn, fmtDateOnly, fmtDate, fmtNum } = locale;
  const platforms = $derived(new Set(clients.map((c) => c.platform)).size);
</script>

{#snippet unknown()}<span class="faint">—</span>{/snippet}

<Card class="pl-plat-card">
  <CardHead title={t("Platforms")} icon={MonitorSmartphone} sub={t("Where this account has signed in, the latest first")}>
    {#if platforms > 1}
      <Badge kind="accent" icon={MonitorSmartphone}>{tn(platforms, "{n} platform", "{n} platforms")}</Badge>
    {:else if clients.length > 1}
      <Badge kind="info">{tn(clients.length, "installed {n} way", "installed {n} ways")}</Badge>
    {/if}
  </CardHead>
  {#if clients.length}
    <ul class="pl-plats">
      {#each clients as c, k (c.platform + "/" + c.channel)}
        {@const Icon = platformIcon(c.platform)}
        <li class={{ latest: k === 0 }}>
          <span class="pl-plat-icon" aria-hidden="true"><Icon class="icon" /></span>
          <div class="pl-plat-main">
            <div class="pl-plat-name">
              <b>{platformName(c.platform)}</b>
              {#if c.channel !== "unknown"}<span title={channelHint(c.channel)}>{channelName(c.channel)}</span>{/if}
              {#if k === 0}<Badge kind="info">{t("Used last")}</Badge>{/if}
            </div>
            <dl class="pl-plat-facts">
              <div><dt>{t("First seen")}</dt><dd title={fmtDate(c.first_seen)}>{fmtDateOnly(c.first_seen)}</dd></div>
              <div>
                <dt>{t("Last seen")}</dt>
                <dd>{#if k === 0 && online}<Badge kind="success dot">{t("Online now")}</Badge>{:else}<TimeAgo at={c.last_seen} />{/if}</dd>
              </div>
              <div><dt>{t("Sign-ins")}</dt><dd class="num">{fmtNum(c.sign_ins)}</dd></div>
              <div><dt>{t("Version")}</dt><dd>{#if c.version}{c.version}{:else}{@render unknown()}{/if}</dd></div>
              <div><dt>{t("Processor")}</dt><dd>{#if c.arch}{c.arch}{:else}{@render unknown()}{/if}</dd></div>
            </dl>
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <Empty compact icon={MonitorSmartphone} title={t("Not known yet")}
      text={t("This account has only signed in with versions of the game that don't say what they run on.")} />
  {/if}
  <div class="pl-net-hint">
    <Info class="icon" aria-hidden="true" />
    <span>{t("The server keeps every platform an account signs in with since its version 0.14.4: an account seen only before that has the one it used last.")}</span>
  </div>
</Card>
