<script lang="ts">
  import { ArrowLeft, Crown, Download, Eye, Film, Info, ListOrdered, Undo2 } from "@lucide/svelte";
  import { createQuery } from "@tanstack/svelte-query";
  import { api } from "#lib/api.ts";
  import { saveFile } from "#lib/download.ts";
  import { gameEnd } from "#lib/games.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { parseDoublesPage, teamName } from "#lib/modes.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/modes.css";
  import type { DoublesDetail } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import { viewer } from "#lib/viewer.svelte.ts";
  import { playerHref } from "#lib/words.ts";
  import { modeActions } from "./actions.svelte.ts";
  import DoublesDelta from "./DoublesDelta.svelte";
  import DoublesStatus from "./DoublesStatus.svelte";
  import ProfileFlag from "./ProfileFlag.svelte";

  /** A stored doubles game's page: its head and actions, the two teams face
   * to face, its facts and its replay. */
  let { g }: { g: DoublesDetail } = $props();

  const TEAM_CLS = ["c-accent", "c-info"];

  const { t, tf, tn, fmtDate, fmtNum } = locale;
  const actions = modeActions();
  // Its room, while it is still on this server, can be watched.
  const live = createQuery(() => ({
    queryKey: ["doubles-live"],
    queryFn: async ({ signal }) => parseDoublesPage(await api("/doubles?limit=1", { signal })).live,
    refetchInterval: 30_000,
  }));
  const room = $derived(g.room !== null ? live.data?.find((x) => x.id === g.room) : undefined);

  function download() {
    const { id, teams, countries, winner, rated, rules, deltas, ended_at } = g;
    const data = { id, teams, countries, winner, rated, rules, deltas, ended_at, ...g.replay_data };
    saveFile("snook-legend-doubles-" + id + ".json", new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  }
</script>

{#snippet teamCard(k: 0 | 1)}
  {@const won = g.winner === k}
  <Card class={["seat-card team-card adm-team", TEAM_CLS[k], won && "won", g.voided_at && "voided"]}>
    <div class="adm-team-head">
      <div>
        <span class="adm-team-label">{k === 0 ? t("Team 1") : t("Team 2")}</span>
        <b class="adm-team-name">{teamName(g.teams[k])}</b>
      </div>
      {#if won}<Badge kind="success" icon={Crown}>{t("Winner")}</Badge>{/if}
    </div>
    <div class="team-players">
      {#each g.teams[k] as name, p (p)}
        <div class="team-player">
          <span class="tp-name">
            <Avatar {name} size="sm" />
            <span class="adm-tp-who">
              <span class="row adm-tp-line">
                <a class="adm-tp-link" href={playerHref(name)}>{name}</a>
                <ProfileFlag code={g.countries[k][p]} />
              </span>
              <span class="tp-place">{p === 0 ? t("first player") : t("partner")}</span>
            </span>
          </span>
          <span class="tp-side">
            {#if g.rated}<DoublesDelta n={g.deltas[k][p]} />{:else}<span class="faint">—</span>{/if}
            <a class="btn sm ghost" href={playerHref(name, "doubles")} aria-label={tf("{name}'s doubles games", { name })}>{t("Their games")}</a>
          </span>
        </div>
      {/each}
    </div>
  </Card>
{/snippet}

<div class="stack modes-page">
  {#snippet back()}<a href="/doubles" class="adm-back"><ArrowLeft class="icon" aria-hidden="true" />{t("Doubles")}</a>{/snippet}
  {#snippet title()}
    <span class="adm-title-row">{tf("Doubles game #{id}", { id: g.id })}<RulesBadge rules={g.rules} long /><DoublesStatus {g} /></span>
  {/snippet}
  <PageHead eyebrow={back} {title}
    sub={tf("Ended {when} · {how} · {n}", { when: fmtDate(g.ended_at), how: gameEnd(g.reason), n: tn(g.shots, "{n} stroke", "{n} strokes") })}>
    {#if room}<Btn label={room.finished ? t("Replay") : t("Watch")} kind="primary" icon={Eye} onclick={() => viewer.open("/live/" + room.id + "/view")} />{/if}
    {#if g.replay_data}<Btn label={t("Download")} icon={Download} onclick={download} />{/if}
    {#if session.isAdmin && g.rated && !g.voided_at}<Btn label={t("Annul the game")} kind="danger-soft" icon={Undo2} onclick={() => actions.voidDoubles(g)} />{/if}
  </PageHead>
  {#if g.voided_at}
    <AlertBox tone="warning" title={tf("Annulled {when}", { when: fmtDate(g.voided_at) })}
      text={t("The four players got their doubles rating change back; it no longer counts as a rated game.")} />
  {/if}
  {#if !g.rated}<AlertBox tone="info" title={t("A casual game")} text={t("No rating changed: there is nothing to annul.")} />{/if}

  <div class="adm-versus">
    {@render teamCard(0)}
    <div class="adm-versus-mid" aria-hidden="true">
      <span>×</span>
    </div>
    {@render teamCard(1)}
  </div>

  <div class="grid-2">
    <Card>
      <CardHead title={t("The game")} icon={ListOrdered} />
      <div class="card-body">
        <dl class="kv adm-kv">
          <dt>{t("Game")}</dt>
          <dd><span class="mono">#{g.id}</span></dd>
          <dt>{t("Room")}</dt>
          <dd>{#if g.room !== null}<span class="mono">{g.room}</span>{:else}—{/if}</dd>
          <dt>{t("Rules")}</dt>
          <dd><RulesBadge rules={g.rules} long /></dd>
          <dt>{t("Status")}</dt>
          <dd><DoublesStatus {g} /></dd>
          <dt>{t("Ended")}</dt>
          <dd>{fmtDate(g.ended_at)}</dd>
          <dt>{t("How it ended")}</dt>
          <dd>{gameEnd(g.reason)}</dd>
          <dt>{t("Strokes")}</dt>
          <dd>{fmtNum(g.shots)}</dd>
          <dt>{t("Replay")}</dt>
          <dd>{g.replay ? (g.strokes !== null ? tn(g.strokes, "kept · {n} stroke", "kept · {n} strokes") : t("kept")) : t("not kept")}</dd>
          {#if g.voided_at}
            <dt>{t("Annulled")}</dt>
            <dd>{fmtDate(g.voided_at)}</dd>
          {/if}
        </dl>
      </div>
    </Card>
    <Card>
      <CardHead title={t("Replay")} icon={Film} />
      <div class="card-body stack">
        {#if room}
          <p>{room.finished ? t("Its room is still on this server: the replay viewer shows it.") : t("It is being played on this server: watch it live.")}</p>
        {:else if g.replay_data}
          <p class="adm-note">
            <Info class="icon" aria-hidden="true" />{t("The portal's viewer shows a doubles game while its room is on this server. This one is kept for the game: download it to keep a copy of its strokes.")}
          </p>
        {:else}
          <p class="adm-note"><Info class="icon" aria-hidden="true" />{t("Only the result was kept.")}</p>
        {/if}
        {#if room || g.replay_data}
          <div class="row">
            {#if room}<Btn label={room.finished ? t("Replay") : t("Watch")} kind="sm primary" icon={Eye} onclick={() => viewer.open("/live/" + room.id + "/view")} />{/if}
            {#if g.replay_data}<Btn label={t("Download")} kind="sm" icon={Download} onclick={download} />{/if}
          </div>
        {/if}
      </div>
    </Card>
  </div>
</div>
