<script lang="ts">
  import {
    Ban, ChevronLeft, ChevronsUp, Coins, Copy, Ellipsis, Gift, Key, Link2, LogOut, Mail, MicOff, Pencil, Scale, Shield, ShieldOff, Star, StickyNote, Trash2,
    TriangleAlert, Undo2, UserX,
  } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { FOREVER, nowSecs } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { RULES, recordOf } from "#lib/rules.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { UserDetail } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import DropMenu, { type MenuEntry } from "#lib/ui/DropMenu.svelte";
  import Flag from "#lib/ui/Flag.svelte";
  import Meter from "#lib/ui/Meter.svelte";
  import RulesMark from "#lib/ui/RulesMark.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import UserBadges from "#lib/ui/UserBadges.svelte";
  import { levelTip, playerHref, rulesName } from "#lib/words.ts";
  import { playerActions } from "./actions.svelte.ts";
  import { copy } from "./copy.ts";
  import { NETWORK_ID } from "./ip.ts";

  /** The player's card: who they are, the key facts, and the actions on them. */
  let { d }: { d: UserDetail } = $props();

  const { t, tf, tn, fmtNum, fmtDate, fmtDateOnly, countryName } = locale;
  const actions = playerActions();
  const refresh = useRefresh();
  const u = $derived(d.user);
  const levelText = $derived(u.level ? levelTip(u) : "");
  const banned = $derived(!!u.banned_until && u.banned_until > nowSecs());
  const muted = $derived(!!u.muted_until && u.muted_until > nowSecs());
  const isSelf = $derived(session.me?.username.toLowerCase() === u.username.toLowerCase());
  const staff = $derived(u.role === "admin" || u.role === "moderator");
  const linked = $derived(d.linked_accounts?.length || 0);

  async function signOutEverywhere() {
    const ok = await dialogs.confirm({
      title: tf("Sign {name} out everywhere?", { name: u.username }),
      text: t("Every session of the account ends; the player signs in again."),
      confirm: t("Sign out"),
      tone: "warning",
    });
    if (ok) void actions.quick(u, "logout-all", {}, t("Signed out everywhere."));
  }

  // A staff member who lost their phone and their recovery codes.
  async function resetTwoStep() {
    const ok = await dialogs.confirm({
      title: tf("Turn {name}'s two-step verification off?", { name: u.username }),
      text: t("For a lost phone. They are signed out of the portal everywhere and set it up again at their next sign-in. Make sure it is really them asking."),
      confirm: t("Turn off"),
      tone: "danger",
      icon: ShieldOff,
    });
    if (ok && (await attempt(() => api("/users/" + seg(u.username) + "/two-step/reset", { method: "POST" }), t("Two-step verification turned off.")))) void refresh();
  }

  const more = $derived<MenuEntry[]>([
    { label: t("Copy the name"), icon: Copy, onSelect: () => copy(u.username) },
    { label: t("Add a staff note"), icon: StickyNote, onSelect: () => actions.note(u, "note") },
    u.status_message ? { label: t("Clear the status message"), icon: Trash2, onSelect: () => void actions.quick(u, "clear-status", {}, t("Status message cleared.")) } : null,
    { label: t("Sign out everywhere"), icon: LogOut, onSelect: () => void signOutEverywhere() },
    ...(session.isAdmin
      ? [
          "-" as const,
          { group: t("Administrators") },
          { label: t("Rename…"), icon: Pencil, onSelect: () => actions.rename(u) },
          { label: t("Change the role…"), icon: Shield, onSelect: () => actions.role(u) },
          { label: t("Set a new password…"), icon: Key, onSelect: () => actions.password(u) },
          { label: t("Give coins…"), icon: Coins, onSelect: () => actions.coins(u) },
          { label: t("Give an item…"), icon: Gift, onSelect: () => void actions.item(u) },
          { label: t("Give VIP days…"), icon: Star, onSelect: () => actions.vip(u) },
          !isSelf && { label: t("Adjust the rating…"), icon: Scale, onSelect: () => actions.rating(u, d.history) },
          !!d.two_step_at && { label: t("Turn two-step verification off…"), icon: ShieldOff, onSelect: () => void resetTwoStep() },
        ]
      : []),
  ]);
</script>

<a class="pl-back" href="/players">
  <ChevronLeft class="icon" aria-hidden="true" />
  {t("Players")}
</a>
<Card class="pl-head">
  <div class="pl-head-main">
    <span class="pl-avatar">
      <Avatar name={u.username} size="lg" code={u.avatar} />
      {#if u.online}<span class="pl-dot" title={t("Online now")}></span>{/if}
    </span>
    <div class="pl-who">
      <h1>{u.username}</h1>
      <div class="pl-badges">
        {#if u.level}<Badge kind="accent" icon={ChevronsUp} title={levelText}>{tf("Level {n}", { n: fmtNum(u.level) })}</Badge>{/if}
        <UserBadges {u} />
        {#if linked}
          <a class="badge warning pl-linked" href={playerHref(u.username) + "#" + NETWORK_ID} title={t("Other accounts were made from the address this one was made from")}>
            <Link2 class="icon" aria-hidden="true" />
            {tn(linked, "{n} account from the same address", "{n} accounts from the same address")}
          </a>
        {/if}
      </div>
    </div>
    {#if !u.deleted_at}
      <div class="pl-actions">
        {#if !isSelf}
          <Btn label={t("Message")} icon={Mail} onclick={() => actions.message(u)} />
          <Btn label={t("Warn")} icon={TriangleAlert} onclick={() => actions.note(u, "warning")} />
          <span class="pl-sep" aria-hidden="true"></span>
          {#if muted}
            <Btn label={t("Unmute")} icon={Undo2} onclick={() => void actions.quick(u, "unmute", {}, t("Unmuted."))} />
          {:else}
            <Btn label={t("Mute")} icon={MicOff} onclick={() => actions.mute(u)} />
          {/if}
          {#if u.online}<Btn label={t("Disconnect")} icon={UserX} onclick={() => actions.kick(u)} />{/if}
          {#if banned}
            <Btn label={t("Lift the ban")} icon={Undo2} onclick={() => actions.unban(u)} />
          {:else}
            <Btn label={t("Ban")} kind="danger-soft" icon={Ban} onclick={() => actions.ban(u)} />
          {/if}
        {/if}
        <DropMenu items={more}>
          {#snippet trigger(props)}
            <button {...props} type="button" class="btn">
              <Ellipsis class="icon" aria-hidden="true" />
              {t("More")}
            </button>
          {/snippet}
        </DropMenu>
      </div>
    {/if}
  </div>
  <dl class="pl-facts">
    {#if u.level}
      <div class="pl-fact-level">
        <dt>{t("Experience")}</dt>
        <dd title={levelText + "\n" + tf("{n} XP in all", { n: fmtNum(u.xp || 0) })}>
          {#if u.level_span}
            <Meter value={u.level_xp || 0} max={u.level_span} label={levelText} />
            <span class="num">{tf("{into} / {span} XP", { into: fmtNum(u.level_xp || 0), span: fmtNum(u.level_span) })}</span>
          {:else}
            <span class="pl-tier">{t("the top level")}</span>
          {/if}
        </dd>
      </div>
    {/if}
    <div>
      <dt>{t("Profile country")}</dt>
      <dd title={u.country || undefined}>
        <Flag code={u.country} />
        {#if u.country}{countryName(u.country)}{:else}<span class="faint">{t("No country")}</span>{/if}
      </dd>
    </div>
    {#each RULES as r (r)}
      {@const x = recordOf(u, r)}
      <div>
        <dt><RulesMark rules={r} />{rulesName(r)}</dt>
        <dd title={tn(x.games, "{n} rated game", "{n} rated games")}>
          <b class={{ faint: !x.games }}>{fmtNum(x.rating)}</b>
          {#if !x.games}
            <span class="pl-tier none">{t("not played yet")}</span>
          {:else if x.tier}
            <span class="pl-tier">{t(x.tier)}</span>
          {/if}
        </dd>
      </div>
    {/each}
    <div>
      <dt>{t("Joined")}</dt>
      <dd title={fmtDate(u.created_at)}>{fmtDateOnly(u.created_at)}</dd>
    </div>
    <div>
      <dt>{t("Last seen")}</dt>
      {#if u.online}<dd class="tone-success">{t("Online now")}</dd>{:else}<dd><TimeAgo at={u.last_seen} /></dd>{/if}
    </div>
    {#if staff}
      <div>
        <dt>{t("Two-step verification")}</dt>
        {#if d.two_step_at}
          <dd class="tone-success" title={fmtDate(d.two_step_at)}>{t("On")}</dd>
        {:else}
          <dd class="tone-warning">{t("Not set up yet")}</dd>
        {/if}
      </div>
    {/if}
    <div class="pl-fact-minor">
      <dt>{t("Account ID")}</dt>
      <dd class="mono">{u.id}</dd>
    </div>
  </dl>
</Card>
{#if banned || muted || u.deleted_at}
  <div class="stack tight pl-alerts">
    {#if u.deleted_at}
      <AlertBox tone="info" title={t("Account deleted")} text={tf("Deleted and anonymised on {when}.", { when: fmtDate(u.deleted_at) })} />
    {/if}
    {#if banned}
      <AlertBox
        tone="danger"
        title={(u.banned_until ?? 0) >= FOREVER ? t("Banned for good") : tf("Banned until {when}", { when: fmtDate(u.banned_until) })}
        text={u.ban_reason ? tf("Reason: {reason}", { reason: u.ban_reason }) : undefined}
      />
    {/if}
    {#if muted}
      <AlertBox tone="warning" title={tf("Muted until {when}", { when: fmtDate(u.muted_until) })} text={t("They can play but not write in the chat.")} />
    {/if}
  </div>
{/if}
