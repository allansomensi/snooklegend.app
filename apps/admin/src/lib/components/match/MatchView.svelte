<script lang="ts" module>
  const SEAT_CLS = ["c-accent", "c-info"] as const;
  const seatCls = (seat?: number) => (seat === 1 ? SEAT_CLS[1] : SEAT_CLS[0]);
</script>

<script lang="ts">
  import { ArrowLeft, ChartColumn, Download, Hourglass, ListOrdered, Play, Timer, Trophy, Undo2 } from "@lucide/svelte";
  import { playerActions } from "#lib/components/player/actions.svelte.ts";
  import { downloadReplay } from "#lib/download.ts";
  import { gameEnd } from "#lib/games.ts";
  import { strokeStats } from "#lib/inbox.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { MatchDetail, MatchStroke } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Chart from "#lib/ui/charts/Chart.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import { viewer } from "#lib/viewer.svelte.ts";
  import { playerHref } from "#lib/words.ts";
  import SeatCard from "./SeatCard.svelte";
  import StrokeTable from "./StrokeTable.svelte";

  /** A stored game, shot by shot: who played what, how, and how long it was
   * thought over. */
  let { d }: { d: MatchDetail } = $props();

  const { t, tf, tn, fmtDate } = locale;
  const actions = playerActions();
  const m = $derived(d.match);
  const strokes = $derived(d.strokes || []);
  const stats = $derived(strokeStats(strokes));
  const seatFilter = $derived(param("seat", "all"));
  const only = $derived(param("only"));
  const shown = $derived(
    strokes.filter((s) => (seatFilter === "all" || String(s.seat) === seatFilter) && (only !== "fouls" || (s.fouls?.length || 0) > 0 || s.kind === "time_foul")),
  );
  const shots = $derived(strokes.filter((s) => s.kind === "shot"));
  const hasThink = $derived(strokes.some((s) => typeof s.think_secs === "number"));
  const broken = $derived(strokes.find((s) => s.error));
  const seatKeys: [string, string][] = $derived([
    [m.names[0], SEAT_CLS[0]],
    [m.names[1], SEAT_CLS[1]],
  ]);
  const strokeLabel = (s: MatchStroke) => tf("Stroke {n}", { n: s.index + 1 }) + " · " + (s.player || "");
  const oneDecimal = (v: number) => new Intl.NumberFormat(locale.lang, { maximumFractionDigits: 1 }).format(v);
</script>

{#snippet crumbs()}
  <nav class="adm-crumbs" aria-label={t("Games")}>
    <a href={playerHref(m.names[0], "games")} class="adm-back"><ArrowLeft class="icon" aria-hidden="true" />{tf("{name}'s games", { name: m.names[0] })}</a>
    <span aria-hidden="true">·</span>
    <a href={playerHref(m.names[1], "games")} class="adm-back">{tf("{name}'s games", { name: m.names[1] })}</a>
  </nav>
{/snippet}

{#snippet title()}
  <span class="adm-title-row">
    {tf("Game #{id}", { id: m.id })}
    <RulesBadge rules={m.rules} long />
    {#if m.rated}<Badge kind="accent">{t("Rated")}</Badge>{:else}<Badge>{t("Casual")}</Badge>{/if}
    {#if m.tournament}<Badge kind="info" icon={Trophy}>{t("Tournament")}</Badge>{/if}
    {#if m.voided_at}<Badge kind="danger" icon={Undo2}>{t("Annulled")}</Badge>{/if}
  </span>
{/snippet}

<div class="stack">
  <PageHead eyebrow={crumbs} {title} sub={tf("Ended {when} · {how} · {n}", { when: fmtDate(m.ended_at), how: gameEnd(m.reason), n: tn(m.shots, "{n} stroke", "{n} strokes") })}>
    {#if strokes.length}
      <Btn label={t("Watch")} kind="primary" icon={Play} onclick={() => viewer.open("/replay/" + m.id + "/view")} />
      <Btn label={t("Download")} icon={Download} onclick={() => void attempt(() => downloadReplay(m.id))} />
    {/if}
    {#if session.isAdmin && m.rated && !m.voided_at}
      <Btn label={t("Annul the game")} kind="danger-soft" icon={Undo2} onclick={() => actions.voidMatch({ id: m.id, names: m.names })} />
    {/if}
  </PageHead>
  {#if m.voided_at}
    <AlertBox tone="warning" title={tf("Annulled {when}", { when: fmtDate(m.voided_at) })} text={t("Both players got their rating change back; it no longer counts as a rated game.")} />
  {/if}

  <div class="adm-versus seats">
    <SeatCard
      name={m.names[0]}
      won={m.winner === 0}
      delta={m.rated ? m.delta[0] : null}
      after={m.rated ? m.ratings_after[0] : null}
      s={stats[0]}
      cls={SEAT_CLS[0]}
      voided={!!m.voided_at}
      replay={!!d.strokes}
    />
    <div class="adm-versus-mid" aria-hidden="true"><span>×</span></div>
    <SeatCard
      name={m.names[1]}
      won={m.winner === 1}
      delta={m.rated ? m.delta[1] : null}
      after={m.rated ? m.ratings_after[1] : null}
      s={stats[1]}
      cls={SEAT_CLS[1]}
      voided={!!m.voided_at}
      replay={!!d.strokes}
    />
  </div>

  {#if broken}<AlertBox tone="warning" title={t("The replay stops early")} text={broken.error} />{/if}

  {#if !d.strokes}
    <Card><Empty icon={ListOrdered} title={t("No replay of this game")} text={t("Only the result was kept: there is no stroke to show.")} /></Card>
  {:else}
    <div class="grid-2">
      <Card>
        <CardHead title={t("Power of each shot")} icon={ChartColumn} sub={t("The cue's speed, in m/s")} />
        <div class="card-body">
          <Chart
            labels={shots.map((s) => String(s.index + 1))}
            titles={shots.map(strokeLabel)}
            every={Math.max(1, Math.ceil(shots.length / 12))}
            height={170}
            width={560}
            bars={{ values: shots.map((s) => s.power || 0), name: t("Power"), cls: SEAT_CLS[0], classes: shots.map((s) => seatCls(s.seat)), keys: seatKeys, format: oneDecimal }}
            unit=" m/s"
          />
        </div>
      </Card>
      <Card>
        <CardHead title={t("Time to think")} icon={Hourglass} sub={hasThink ? t("From the shot clock's start to the shot, in seconds") : t("Kept for games played from 0.12 on")} />
        <div class="card-body">
          {#if hasThink}
            <Chart
              labels={strokes.map((s) => String(s.index + 1))}
              titles={strokes.map(strokeLabel)}
              every={Math.max(1, Math.ceil(strokes.length / 12))}
              height={170}
              width={560}
              bars={{ values: strokes.map((s) => s.think_secs || 0), name: t("Seconds"), cls: SEAT_CLS[0], classes: strokes.map((s) => seatCls(s.seat)), keys: seatKeys }}
              unit=" s"
            />
          {:else}
            <Empty icon={Timer} title={t("Not kept for this game")} />
          {/if}
        </div>
      </Card>
    </div>
    <Card>
      <CardHead
        title={t("Every stroke")}
        icon={ListOrdered}
        sub={shown.length === strokes.length ? tn(strokes.length, "{n} stroke", "{n} strokes") : tf("{n} of {all} strokes", { n: shown.length, all: strokes.length })}
      >
        <Segmented
          name={t("Player")}
          value={seatFilter}
          onChange={(v) => setParams({ seat: v === "all" ? null : v })}
          options={[
            ["all", t("Both")],
            ["0", m.names[0]],
            ["1", m.names[1]],
          ]}
        />
        <label class="check">
          <input type="checkbox" checked={only === "fouls"} onchange={(e) => setParams({ only: e.currentTarget.checked ? "fouls" : null })} />
          {t("Fouls only")}
        </label>
      </CardHead>
      {#if shown.length}
        <StrokeTable strokes={shown} rules={m.rules} />
      {:else}
        <Empty compact icon={ListOrdered} title={t("No stroke matches")} />
      {/if}
    </Card>
  {/if}
</div>
