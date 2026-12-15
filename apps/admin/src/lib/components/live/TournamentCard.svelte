<script lang="ts" module>
  import { msg } from "#lib/i18n/index.ts";

  /** The host the server gives the tournaments it runs itself. */
  const SERVER_HOST = "Snook Legend";

  /** Each state: its name and the badge's classes. */
  const STATES: Record<string, [string, string]> = {
    registering: [msg("Signing up"), "warning"],
    running: [msg("Running"), "success dot"],
    finished: [msg("Finished"), ""],
  };
</script>

<script lang="ts">
  import { Crown, Lock, Trophy, X } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { recordOf } from "#lib/rules.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { Tournament } from "#lib/types.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import Card from "#lib/ui/Card.svelte";
  import Meter from "#lib/ui/Meter.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import { playerHref } from "#lib/words.ts";
  import ArenaStandings from "./ArenaStandings.svelte";
  import Bracket from "./Bracket.svelte";
  import { pictureOf, standingsOf } from "./live-data.ts";

  /** A tournament on the server now: what it is, its figures, and its
   * bracket (knockout), standings (arena) or players (signing up). */
  let { tm }: { tm: Tournament } = $props();

  const { t, tf, fmtNum } = locale;
  const refresh = useRefresh();
  const cancelling = new Busy();
  const state = $derived(STATES[tm.state] ?? [tm.state, ""]);

  async function cancel() {
    const ok = await dialogs.confirm({
      title: tf("Call off “{name}”?", { name: tm.name }),
      text: t("Every entry fee goes back and the players are told. It can't be undone."),
      confirm: t("Call off"),
    });
    if (ok && (await cancelling.run(() => attempt(() => api("/tournaments/" + seg(tm.id) + "/cancel", { method: "POST" }), t("Tournament called off."))))) void refresh();
  }

  const ratings = $derived(new Map(tm.players.map((p) => [p.username, recordOf(p, tm.rules).rating])));
  // The server names itself (the game's name, which no username can be:
  // they have no spaces) as the host of the tournaments it runs.
  const host = $derived(tm.host && tm.host !== SERVER_HOST ? tm.host : null);
  const rounds = $derived(tm.rounds || []);
  const standings = $derived(standingsOf(tm));
  const prizes = $derived(tm.prizes || [0, 0]);
  // The runner-up: whoever lost the final.
  const runnerUp = $derived.by(() => {
    const final = rounds[rounds.length - 1]?.[0];
    return tm.champion && final && (final.winner === 0 || final.winner === 1) ? final.players[1 - final.winner] : null;
  });
  const when = $derived(
    tm.state === "registering" && tm.starts_at
      ? { label: t("Starts"), at: tm.starts_at }
      : tm.state === "running" && tm.format === "arena" && tm.ends_at
        ? { label: t("Ends"), at: tm.ends_at }
        : tm.state === "running" && tm.starts_at
          ? { label: t("Started"), at: tm.starts_at }
          : null,
  );
</script>

<Card class={["live-tm", tm.state]}>
  <div class="live-tm-head">
    <span class="live-tm-icon" aria-hidden="true"><Trophy class="icon" /></span>
    <div class="live-tm-title">
      <h3>
        <span class="live-tm-name">{tm.name}</span>
        <Badge kind={state[1]}>{t(state[0])}</Badge>
      </h3>
      <span class="badges">
        <RulesBadge rules={tm.rules} />
        <Badge>{tm.format === "arena" ? t("Arena") : t("Knockout")}</Badge>
        {#if tm.rated}<Badge kind="accent">{t("Rated")}</Badge>{:else}<Badge>{t("Casual")}</Badge>{/if}
        {#if tm.private}<Badge icon={Lock}>{t("Private")}</Badge>{/if}
      </span>
    </div>
    {#if session.isAdmin && tm.state === "registering"}
      <Btn label={t("Call off")} kind="sm danger-soft" icon={X} busy={cancelling.busy} onclick={() => void cancel()} class="live-tm-action" />
    {/if}
  </div>

  <dl class="live-facts">
    <div>
      <dt>{t("Players")}</dt>
      <dd class="num">
        {tf("{n} of {size}", { n: fmtNum(tm.players.length), size: fmtNum(tm.size) })}
        {#if tm.state === "registering"}<Meter value={tm.players.length} max={tm.size} label={t("Players")} />{/if}
      </dd>
    </div>
    <div>
      <dt>{t("Entry")}</dt>
      <dd class="num">{tm.entry_fee ? tf("{n} coins", { n: fmtNum(tm.entry_fee) }) : t("Free")}</dd>
    </div>
    {#if prizes[0] || prizes[1]}
      <div>
        <dt>{t("Prizes")}</dt>
        <dd class="num" title={tf("Champion: {first} coins · runner-up: {second} coins", { first: fmtNum(prizes[0]), second: fmtNum(prizes[1]) })}>
          {tf("{first} · {second} coins", { first: fmtNum(prizes[0]), second: fmtNum(prizes[1]) })}
        </dd>
      </div>
    {/if}
    <div>
      <dt>{t("Organised by")}</dt>
      <dd class="ellipsis">{#if host}<a href={playerHref(host)}>{host}</a>{:else}{t("The server")}{/if}</dd>
    </div>
    {#if when}
      <div>
        <dt>{when.label}</dt>
        <dd><TimeAgo at={when.at} /></dd>
      </div>
    {/if}
  </dl>

  <div class="live-tm-body">
    {#if tm.champion}
      <div class="live-champ">
        <span class="live-champ-icon" aria-hidden="true"><Crown class="icon" /></span>
        <div class="live-champ-who">
          <span>{t("Champion")}</span>
          <a href={playerHref(tm.champion)}>{tm.champion}</a>
        </div>
        {#if runnerUp}
          <div class="live-champ-who second">
            <span>{t("Runner-up")}</span>
            <a href={playerHref(runnerUp)}>{runnerUp}</a>
          </div>
        {/if}
      </div>
    {/if}
    {#if tm.format !== "arena" && rounds.length}
      <Bracket {rounds} {ratings} />
    {:else if tm.format === "arena" && standings.length}
      <ArenaStandings {tm} {ratings} />
    {:else if tm.players.length}
      <div class="live-chips">
        {#each tm.players as p (p.username)}
          <a class="live-chip" href={playerHref(p.username)}>
            <Avatar name={p.username} size="xs" code={pictureOf(p)} />
            <span class="ellipsis">{p.username}</span>
            <span class="num faint">{fmtNum(ratings.get(p.username))}</span>
          </a>
        {/each}
      </div>
    {:else}
      <p class="faint">{t("Nobody has signed up yet.")}</p>
    {/if}
  </div>
</Card>
