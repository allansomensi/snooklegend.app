<script lang="ts">
  import { Users } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { recordOf } from "#lib/rules.ts";
  import type { DoublesRecord, RulesId, User } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import RulesMark from "#lib/ui/RulesMark.svelte";
  import { playerHref, rulesName } from "#lib/words.ts";

  /** A player's standing under one of the rules: the rating, their league
   * (the one of the peak; marked while the provisional games hold it back),
   * the peak, and the record; their doubles rating under the same rules
   * below it. `now` marks the rules they play right now. */
  let { u, r, now, doubles }: { u: User; r: RulesId; now: boolean; doubles: DoublesRecord } = $props();
  const { t, tn, fmtNum, fmtPct } = locale;
  const x = $derived(recordOf(u, r));
</script>

<section class={["card rules-card", r, !x.games && "unplayed"]} aria-label={rulesName(r)}>
  <div class="rc-head">
    <span class="rc-title"><RulesMark rules={r} />{rulesName(r)}</span>
    {#if now}<Badge kind="success dot">{t("Playing these now")}</Badge>{/if}
  </div>
  <div class="rc-main">
    <span class="rc-rating">{fmtNum(x.rating)}</span>
    {#if x.tier}<span class="rc-tier">{t(x.tier)}</span>{/if}
    {#if x.tier && x.provisional && x.games}
      <Badge kind="outline" title={t("In the first 10 rated games under these rules the league goes no higher than Amateur II.")}>{t("provisional")}</Badge>
    {/if}
    <span class="rc-peak faint">{tn(x.peak_rating, "peak {n}", "peak {n}")}</span>
  </div>
  {#if x.games}
    <div class="rc-stats">
      <span><b>{fmtNum(x.games)}</b> {tn(x.games, "rated game", "rated games")}</span>
      <span><b>{fmtNum(x.wins)}</b> {tn(x.wins, "win", "wins")}</span>
      <span><b>{fmtPct((x.wins * 100) / x.games, 1)}</b> {t("won")}</span>
    </div>
  {:else}
    <div class="rc-stats faint">{t("No rated game under these rules yet.")}</div>
  {/if}
  <div class="rc-doubles">
    <span class="rc-d-label"><Users class="icon" aria-hidden="true" />{t("Doubles")}</span>
    <span class="rc-d-rating">{fmtNum(doubles.rating)}</span>
    {#if doubles.games}
      <span>{tn(doubles.peak_rating, "peak {n}", "peak {n}")}</span>
      <span><b>{fmtNum(doubles.games)}</b> {tn(doubles.games, "rated game", "rated games")}</span>
      <span><b>{fmtNum(doubles.wins)}</b> {tn(doubles.wins, "win", "wins")}</span>
      <span><b>{fmtPct((doubles.wins * 100) / doubles.games, 1)}</b> {t("won")}</span>
    {:else}
      <span class="faint">{t("no rated doubles game")}</span>
    {/if}
    <a class="rc-d-link" href={playerHref(u.username, "doubles")}>{t("Doubles games")}</a>
  </div>
</section>
