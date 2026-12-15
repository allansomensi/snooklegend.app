<script lang="ts">
  import { Crown } from "@lucide/svelte";
  import type { SeatStats } from "#lib/inbox.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Card from "#lib/ui/Card.svelte";
  import { playerHref } from "#lib/words.ts";

  /** One side of a stored game: the player, whether they won, their rating
   * change, and their shots in numbers (when the game has a replay). */
  let { name, won, delta, after, s, cls, voided, replay }: {
    name: string;
    won: boolean;
    delta: number | null;
    after: number | null;
    s: SeatStats;
    cls: string;
    voided: boolean;
    replay: boolean;
  } = $props();

  const { t, tf, fmtNum, fmtPct } = locale;
  const dec = (v: number | null) => (v === null ? "—" : new Intl.NumberFormat(locale.lang, { maximumFractionDigits: 1 }).format(v));
  const tiles = $derived<[string, string, string?][]>([
    [fmtNum(s.shots), t("Shots")],
    [s.shots ? fmtPct((s.potting * 100) / s.shots, 0) : "—", t("Shots that made a ball"), s.shots ? tf("{n} of {all}", { n: fmtNum(s.potting), all: fmtNum(s.shots) }) : undefined],
    [fmtNum(s.balls), t("Balls made")],
    [fmtNum(s.fouls), t("Fouls")],
    [s.avgPower === null ? "—" : dec(s.avgPower) + " m/s", t("Power"), s.maxPower === null ? undefined : tf("most {n}", { n: dec(s.maxPower) + " m/s" })],
    [s.avgThink === null ? "—" : dec(s.avgThink) + " s", t("Time to think"), s.maxThink === null ? undefined : tf("longest {n}", { n: dec(s.maxThink) + " s" })],
    [fmtNum(s.timeouts), t("Shot clock ran out")],
  ]);
</script>

<Card class={["adm-team adm-seat", cls, won && "won"]}>
  <div class="adm-team-head">
    <div class="adm-seat-who">
      <Avatar {name} />
      <div>
        <a class="adm-seat-name" href={playerHref(name)}>{name}</a>
        <span class="adm-seat-links">
          <a href={playerHref(name, "games")}>{t("Their games")}</a>
          <a href={playerHref(name, "moderation")}>{t("Moderation")}</a>
        </span>
      </div>
    </div>
    <div class="adm-seat-result">
      {#if won}<Badge kind="success" icon={Crown}>{t("Winner")}</Badge>{/if}
      {#if delta !== null}
        <span class={["adm-seat-delta", voided && "voided"]} title={voided ? t("Given back") : undefined}>
          <b class={["delta", delta > 0 && "up", delta < 0 && "down"]}>{(delta > 0 ? "+" : "") + fmtNum(delta)}</b>
          <span class="faint">→ {fmtNum(after || 0)}</span>
        </span>
      {/if}
    </div>
  </div>
  {#if replay}
    <dl class="adm-seat-stats">
      {#each tiles as [v, label, sub] (label)}
        <div>
          <dt>{label}</dt>
          <dd><b>{v}</b>{#if sub}<span>{sub}</span>{/if}</dd>
        </div>
      {/each}
    </dl>
  {/if}
</Card>
