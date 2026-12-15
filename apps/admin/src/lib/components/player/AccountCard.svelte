<script lang="ts" module>
  import { msg } from "#lib/i18n/index.ts";

  /** Where a player online is, in words. */
  const PRESENCE: Record<string, string> = { available: msg("In the lounge"), waiting: msg("At a table, waiting"), playing: msg("Playing") };
</script>

<script lang="ts">
  import { Copy, ShieldCheck, UserRound } from "@lucide/svelte";
  import PlatformBadge from "#lib/components/platform/PlatformBadge.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { UserDetail } from "#lib/types.ts";
  import AdminOnly from "#lib/ui/AdminOnly.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Country from "#lib/ui/Country.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import { roleLabel } from "#lib/words.ts";
  import { playerActions } from "./actions.svelte.ts";
  import { copy } from "./copy.ts";

  /** Who the account is: its name, role, e-mails, dates and game. */
  let { d }: { d: UserDetail } = $props();
  const { t, fmtDate } = locale;
  const actions = playerActions();
  const u = $derived(d.user);
  const presence = $derived(d.presence ? (Object.hasOwn(PRESENCE, d.presence.status) ? t(PRESENCE[d.presence.status]) : d.presence.status) : null);
</script>

{#snippet none()}<span class="faint">{t("none")}</span>{/snippet}

<Card>
  <CardHead title={t("Account")} icon={UserRound} />
  <div class="card-body pl-kv-body">
    <dl class="kv pl-kv">
      <dt>{t("Username")}</dt>
      <dd>
        <b>{u.username}</b>
        <Btn label={t("Copy the name")} kind="sm ghost" icon={Copy} iconOnly onclick={() => copy(u.username)} />
      </dd>
      <dt>{t("Role")}</dt>
      <dd>{roleLabel(u.role)}</dd>
      <dt>{t("Profile country")}</dt>
      <dd><Country code={u.country} /></dd>
      <dt>{t("Recovery e-mail")}</dt>
      <dd>
        {#if u.recovery_email}
          <span class="ellipsis">{u.recovery_email}</span>
          {#if d.recovery_email_confirmed === true}
            <Badge kind="success" icon={ShieldCheck}>{t("confirmed")}</Badge>
          {:else if d.recovery_email_confirmed === false}
            <Badge kind="warning">{t("not confirmed yet")}</Badge>
          {/if}
        {:else if d.private_hidden}
          <AdminOnly />
        {:else}
          {@render none()}
        {/if}
      </dd>
      <dt>{t("Payment e-mail")}</dt>
      <dd>
        {#if d.payment_email}{d.payment_email}{:else if d.private_hidden}<AdminOnly />{:else}{@render none()}{/if}
      </dd>
      <dt>{t("Created")}</dt>
      <dd>{fmtDate(u.created_at)}</dd>
      <dt>{t("Last seen")}</dt>
      <dd>{#if u.online}<Badge kind="success dot">{t("Online now")}</Badge>{:else}{fmtDate(u.last_seen)}{/if}</dd>
      <dt>{t("Plays on")}</dt>
      <dd>
        {#if d.client}
          <PlatformBadge client={d.client} />
          {#if d.client.version}<span class="faint">{d.client.version}{d.client.arch ? " · " + d.client.arch : ""}</span>{/if}
        {:else}
          <span class="faint">{t("Not known yet (an older version of the game)")}</span>
        {/if}
      </dd>
      {#if presence && d.presence}
        <dt>{t("Right now")}</dt>
        <dd>{presence}<RulesBadge rules={d.presence.rules} long /></dd>
      {/if}
      <dt>{t("Status message")}</dt>
      <dd>
        {#if u.status_message}
          <span class="pl-status">“{u.status_message}”</span>
          <Btn label={t("Clear")} kind="sm" onclick={() => void actions.quick(u, "clear-status", {}, t("Status message cleared."))} />
        {:else}
          {@render none()}
        {/if}
      </dd>
    </dl>
  </div>
</Card>
