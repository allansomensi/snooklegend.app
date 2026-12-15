<script lang="ts">
  import { pocketName, foulText } from "#lib/components/viewer/strokes.ts";
  import { spinPoint } from "#lib/inbox.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import type { MatchStroke, RulesId } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";

  /** A stored game's strokes, one a row: who played, how (power, spin, aim,
   * where the cue ball was placed), the call, what was made, the fouls and
   * how long it was thought over. */
  let { strokes, rules }: { strokes: MatchStroke[]; rules: RulesId } = $props();

  const { t, tf } = locale;
  const dec = (v: number | null | undefined, digits = 1) =>
    typeof v === "number" ? new Intl.NumberFormat(locale.lang, { maximumFractionDigits: digits }).format(v) : "—";
  const signed = (v: number) => new Intl.NumberFormat(locale.lang, { maximumFractionDigits: 2, signDisplay: "exceptZero" }).format(v);
  const kindWord = (s: MatchStroke) =>
    s.kind === "time_foul"
      ? t("ran out of time")
      : s.kind === "resign"
        ? t("resigned")
        : s.kind === "abandon"
          ? t("left the game")
          : s.kind === "choice"
            ? s.option || ""
            : s.break
              ? t("break")
              : t("shot");
</script>

<!-- Where the tip struck the cue ball, drawn on its face. -->
{#snippet spinDot(spin: MatchStroke["spin"])}
  {@const [x, y] = spinPoint(spin)}
  {@const label = tf("side {x} · top {y}", { x: signed(x), y: signed(y) })}
  <span class="spin" title={label}>
    <svg viewBox="-12 -12 24 24" width={22} height={22} aria-hidden="true">
      <circle r={11} class="spin-ball" />
      <line x1={-11} x2={11} y1={0} y2={0} class="spin-axis" />
      <line y1={-11} y2={11} x1={0} x2={0} class="spin-axis" />
      <circle cx={x * 8.5} cy={-y * 8.5} r={2.6} class="spin-tip" />
    </svg>
    <span class="sr-only">{label}</span>
  </span>
{/snippet}

<DataTable
  class="strokes"
  cards={false}
  headers={[
    "#",
    t("Player"),
    t("Stroke"),
    { label: t("Power"), cls: "num" },
    t("Spin"),
    { label: t("Aim"), cls: "num" },
    t("Cue ball in hand"),
    t("Called"),
    t("Made"),
    t("Fouls"),
    { label: t("Think"), cls: "num" },
  ]}
>
  {#each strokes as s (s.index)}
    {@const foul = (s.fouls?.length || 0) > 0 || s.kind === "time_foul"}
    {@const made = (s.potted || []).filter((p) => p.ball !== 0)}
    {@const scratch = (s.potted || []).some((p) => p.ball === 0)}
    <tr class={[foul && "foul", "seat" + (s.seat ?? 0)]}>
      <td class="mono faint">{s.index + 1}</td>
      <td><b class={"seat-name s" + (s.seat ?? 0)}>{s.player}</b></td>
      <td>
        <span class="badges">
          <span>{kindWord(s)}</span>
          {#if s.timeout}<Badge kind="warning">{t("shot clock")}</Badge>{/if}
          {#if s.continues}<Badge kind="success">{t("plays on")}</Badge>{/if}
        </span>
        {#if s.error}<div class="faint">{s.error}</div>{/if}
      </td>
      <td class="num">{s.kind === "shot" ? dec(s.power) : "—"}</td>
      <td>{#if s.kind === "shot"}{@render spinDot(s.spin)}{:else}—{/if}</td>
      <td class="num" title={s.kind === "shot" && s.elevation_degrees ? tf("elevation {n}°", { n: dec(s.elevation_degrees) }) : undefined}>
        {s.kind === "shot" ? dec(s.aim_degrees) + "°" + (s.elevation_degrees ? " ↑" + dec(s.elevation_degrees, 0) + "°" : "") : "—"}
      </td>
      <td class="mono nowrap">{s.cue_ball ? dec(s.cue_ball[0], 0) + ", " + dec(s.cue_ball[1], 0) : "—"}</td>
      <td class="nowrap">
        {#if s.called}
          {pocketName(s.called)}
        {:else if rules === "official" && s.kind === "shot" && !s.break}
          <span class="faint">{t("safety")}</span>
        {:else}
          —
        {/if}
      </td>
      <td>
        <span class="badges">
          {#each made as p, k (k)}<span class={"ball b" + p.ball} title={pocketName(p.pocket)}>{p.ball}</span>{/each}
          {#if scratch}<Badge kind="danger">{t("cue ball")}</Badge>{/if}
          {#if !made.length && !scratch && s.kind === "shot"}<span class="faint">—</span>{/if}
        </span>
      </td>
      <td class="wrap">{(s.fouls || []).map(foulText).join(" · ") || (s.kind === "time_foul" ? t("ran out of time") : "")}</td>
      <td class="num">{typeof s.think_secs === "number" ? dec(s.think_secs) + " s" : "—"}</td>
    </tr>
  {/each}
</DataTable>
